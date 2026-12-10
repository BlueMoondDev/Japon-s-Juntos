aplicarTema();
api('me').then(r=>{if(r.me)location.replace('hoy.html')}).catch(()=>{});
document.body.innerHTML=`<main class="login"><h1>日本語 juntos</h1><p>Una palabra cada día, con calma.</p><form id="lf"><label>Usuario<input name="user" autocomplete="username" required></label><label>Contraseña<input name="pass" type="password" autocomplete="current-password" required></label><div class="row"><button class="pri">Entrar</button></div><p id="err" role="alert"></p></form></main>`;
$('#lf').onsubmit=async e=>{e.preventDefault();$('#err').textContent='Entrando…';try{await api('login','POST',Object.fromEntries(new FormData(e.target)));location.href='hoy.html'}catch(er){$('#err').textContent=er.message}};
