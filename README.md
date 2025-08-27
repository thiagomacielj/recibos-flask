# Gerador de Recibo (Flask + SQLite)

Este projeto transforma o seu arquivo HTML em um sistema web usando Python (Flask) e banco de dados SQLite, mantendo exatamente o layout e estilos originais (Tailwind + FontAwesome via CDN).

## Como executar
1. Crie e ative um ambiente virtual (opcional, mas recomendado).
2. Instale as dependências:
   ```bash
   pip install -r requirements.txt
   ```
3. Rode a aplicação:
   ```bash
   python app.py
   ```
4. Acesse no navegador: http://localhost:5000

## O que foi mantido
- Estrutura de HTML, classes Tailwind e ícones FontAwesome idênticos ao arquivo original.
- Animações, responsividade e comportamento visual.
- Botão **Imprimir** e **Download PDF**: ambos abrem a caixa de impressão do navegador (você pode escolher "Salvar como PDF").

## O que mudou
- Os registros agora são salvos no banco de dados SQLite em vez de `localStorage`.
- Foi criada uma API REST:
  - `GET /api/receipts` — lista recibos
  - `POST /api/receipts` — cria recibo
  - `PUT /api/receipts/<id>` — atualiza recibo
  - `DELETE /api/receipts/<id>` — remove recibo
  - `GET /api/analytics` — dados para o dashboard

## Estrutura
- `app.py` — servidor Flask + modelos + rotas API
- `templates/recibo.html` — seu HTML original (com `<script src="/static/js/app.js">` no fim)
- `static/js/app.js` — JavaScript separado com chamadas à API

Sinta-se à vontade para pedir ajustes (autenticação, exportação de PDF nativa, multiusuário, etc.).
