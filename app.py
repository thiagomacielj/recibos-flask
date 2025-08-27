
from datetime import datetime, date
from flask import Flask, jsonify, request, render_template, abort, make_response
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func
import os

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(app.root_path, 'recibos.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

class Receipt(db.Model):
    __tablename__ = 'receipts'
    id = db.Column(db.Integer, primary_key=True)
    number = db.Column(db.String(64), nullable=False)
    amount = db.Column(db.Float, nullable=False, default=0.0)
    payer = db.Column(db.String(255), nullable=False)
    document = db.Column(db.String(64), nullable=True)
    description = db.Column(db.Text, nullable=False)
    date = db.Column(db.Date, nullable=False)
    receiver = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "number": self.number,
            "amount": self.amount,
            "payer": self.payer,
            "document": self.document or "",
            "description": self.description,
            "date": self.date.isoformat(),
            "receiver": self.receiver,
            "createdAt": self.created_at.isoformat() + "Z",
        }

with app.app_context():
    db.create_all()

@app.route("/")
def index():
    # Render the original layout (unchanged design) from templates/recibo.html
    return render_template("recibo.html")

# ------- API --------

@app.route("/api/receipts", methods=["GET"])
def list_receipts():
    receipts = Receipt.query.order_by(Receipt.created_at.desc()).all()
    return jsonify([r.to_dict() for r in receipts])

@app.route("/api/receipts", methods=["POST"])
def create_receipt():
    data = request.get_json(silent=True) or {}
    required = ["number", "amount", "payer", "description", "date", "receiver"]
    if not all(k in data and str(data[k]).strip() != "" for k in required):
        return jsonify({"error": "Campos obrigatórios ausentes."}), 400

    try:
        rec_date = date.fromisoformat(data["date"])
    except Exception:
        return jsonify({"error": "Data inválida. Use o formato YYYY-MM-DD."}), 400

    try:
        amount = float(data["amount"])
    except Exception:
        return jsonify({"error": "Valor inválido."}), 400

    r = Receipt(
        number=str(data["number"]),
        amount=amount,
        payer=str(data["payer"]),
        document=str(data.get("document") or ""),
        description=str(data["description"]),
        date=rec_date,
        receiver=str(data["receiver"]),
    )
    db.session.add(r)
    db.session.commit()
    return jsonify(r.to_dict()), 201

@app.route("/api/receipts/<int:rid>", methods=["PUT"])
def update_receipt(rid: int):
    r = Receipt.query.get_or_404(rid)
    data = request.get_json(silent=True) or {}

    for field in ["number", "payer", "document", "description", "receiver"]:
        if field in data:
            setattr(r, field, str(data[field]))

    if "amount" in data:
        try:
            r.amount = float(data["amount"])
        except Exception:
            return jsonify({"error": "Valor inválido."}), 400

    if "date" in data:
        try:
            r.date = date.fromisoformat(data["date"])
        except Exception:
            return jsonify({"error": "Data inválida."}), 400

    db.session.commit()
    return jsonify(r.to_dict())

@app.route("/api/receipts/<int:rid>", methods=["DELETE"])
def delete_receipt(rid: int):
    r = Receipt.query.get_or_404(rid)
    db.session.delete(r)
    db.session.commit()
    return jsonify({"ok": True})

@app.route("/api/analytics", methods=["GET"])
def analytics():
    # Total
    total_receipts = db.session.query(func.count(Receipt.id)).scalar() or 0
    total_amount = db.session.query(func.coalesce(func.sum(Receipt.amount), 0.0)).scalar() or 0.0

    # Current month
    now = datetime.utcnow().date()
    monthly_count = db.session.query(func.count(Receipt.id)).filter(
        func.strftime("%Y-%m", Receipt.date) == now.strftime("%Y-%m")
    ).scalar() or 0

    avg_ticket = float(total_amount) / total_receipts if total_receipts else 0.0

    # Monthly distribution (counts per month in current year)
    months = [0]*12
    rows = db.session.query(func.strftime("%m", Receipt.date).label("m"),
                            func.count(Receipt.id)).group_by("m").all()
    for m, c in rows:
        idx = int(m) - 1
        if 0 <= idx < 12:
            months[idx] = c

    # Top clients by total amount
    top_rows = db.session.query(Receipt.payer,
                                func.coalesce(func.sum(Receipt.amount), 0.0).label("total"),
                                func.count(Receipt.id).label("count"))\
                         .group_by(Receipt.payer)\
                         .order_by(func.sum(Receipt.amount).desc())\
                         .limit(5).all()

    top_clients = [{
        "payer": r[0],
        "total": float(r[1]),
        "count": int(r[2])
    } for r in top_rows]

    # Recent activity (last 5)
    recent = Receipt.query.order_by(Receipt.created_at.desc()).limit(5).all()

    return jsonify({
        "stats": {
            "totalReceipts": int(total_receipts),
            "totalAmount": float(total_amount),
            "monthlyReceipts": int(monthly_count),
            "averageTicket": float(avg_ticket),
        },
        "monthlyData": months,
        "topClients": top_clients,
        "recent": [r.to_dict() for r in recent],
    })

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(host="0.0.0.0", port=5000, debug=True)
