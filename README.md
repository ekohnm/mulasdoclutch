# Mulas do Clutch

1. Instale o Node.js (nodejs.org, versão LTS).
2. Dê dois cliques em `iniciar.bat` (ou rode `npm install` e `npm start`).
3. Abra http://localhost:3000.
4. Para os amigos entrarem, rode em outro terminal: `cloudflared tunnel --url http://localhost:3000`
   e mande o link `https://....trycloudflare.com` que ele mostrar. (Grátis, sem conta.)

Senha opcional: defina a variável `SALA_SENHA` antes de iniciar (ex.: `set SALA_SENHA=1234` no Windows).
Hospedagem fixa e grátis: suba esta pasta no GitHub e crie um Web Service no Render (Build: `npm install`, Start: `npm start`).
