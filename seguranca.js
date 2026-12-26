/* Área do dono — segurança demonstrativa.
 *
 * Nesta página demonstrativa não há servidor: a credencial de teste fica
 * só neste navegador, guardada como hash com sal (PBKDF2), nunca em texto
 * puro. Num projeto real de cliente, login, sessões, registro de acessos
 * e a verificação em duas etapas rodam no servidor, com o mesmo desenho:
 * senha forte, código de aplicativo autenticador (TOTP), sessão que expira
 * por inatividade, registro de acessos e desconectar de todos os aparelhos.
 *
 * Pagamento não passa por aqui: cartão só é informado na página segura da
 * operadora de pagamento (link de pagamento) ou via Pix do negócio. Esta
 * página nunca pede nem guarda número, validade ou CVV de cartão.
 */
(function () {
  "use strict";

  var INATIVIDADE_MS = 15 * 60 * 1000;
  var SESSAO_MAX_MS = 8 * 60 * 60 * 1000;
  var MAX_FALHAS = 5;
  var BLOQUEIO_MS = 5 * 60 * 1000;
  var ITERACOES = 210000;
  var SENHAS_COMUNS = [
    "senha123", "12345678", "123456789", "1234567890", "qwerty123",
    "password", "password123", "admin123", "dono1234", "mudar123",
    "teste123", "brasil123", "futebol123", "amor1234", "deus1234",
    "123mudar", "abcd1234", "1q2w3e4r", "qazwsx123", "senha1234"
  ];

  /* ---------- utilidades ---------- */

  function bytesParaBase64Url(bytes) {
    var bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlParaBytes(texto) {
    var b64 = texto.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function aleatorio(n) {
    var bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    return bytes;
  }

  function iguais(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    var dif = 0;
    for (var i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return dif === 0;
  }

  function normalizar(texto) {
    return String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /* ---------- política de senha forte ---------- */

  function avaliarSenha(senha, termosProibidos) {
    var problemas = [];
    var s = String(senha || "");
    if (s.length < 12) problemas.push("pelo menos 12 caracteres");
    if (!/[a-z]/.test(s)) problemas.push("uma letra minúscula");
    if (!/[A-Z]/.test(s)) problemas.push("uma letra maiúscula");
    if (!/\d/.test(s)) problemas.push("um número");
    if (!/[^A-Za-z0-9]/.test(s)) problemas.push("um símbolo (ex.: !, #, @)");
    if (/(.)\1\1/.test(s)) problemas.push("sem repetir o mesmo caractere 3 vezes seguidas");
    if (/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwerty|asdf)/i.test(s)) {
      problemas.push("sem sequências óbvias (1234, abcd, qwerty)");
    }
    var limpa = normalizar(s).replace(/[^a-z0-9]/g, "");
    if (SENHAS_COMUNS.some(function (comum) { return limpa.indexOf(comum) !== -1; })) {
      problemas.push("sem senhas comuns ou previsíveis");
    }
    (termosProibidos || []).forEach(function (termo) {
      var t = normalizar(termo).replace(/[^a-z0-9]/g, "");
      if (t.length >= 4 && limpa.indexOf(t) !== -1) {
        problemas.push("sem o nome do negócio na senha");
      }
    });
    var pontos = 0;
    if (s.length >= 12) pontos++;
    if (s.length >= 16) pontos++;
    if (/[a-z]/.test(s) && /[A-Z]/.test(s)) pontos++;
    if (/\d/.test(s)) pontos++;
    if (/[^A-Za-z0-9]/.test(s)) pontos++;
    return { ok: problemas.length === 0, problemas: problemas, forca: Math.min(pontos, 5) };
  }

  /* ---------- criptografia (WebCrypto) ---------- */

  function derivarBits(senha, sal, bits) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveBits"])
      .then(function (chave) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", salt: sal, iterations: ITERACOES, hash: "SHA-256" }, chave, bits);
      })
      .then(function (buf) { return new Uint8Array(buf); });
  }

  function hashSenha(senha, sal) {
    return derivarBits(senha, sal, 256).then(bytesParaBase64Url);
  }

  function sha256Hex(texto) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)).then(function (buf) {
      return Array.from(new Uint8Array(buf)).map(function (b) {
        return b.toString(16).padStart(2, "0");
      }).join("");
    });
  }

  function cifrarComSenha(senha, textoPuro) {
    var sal = aleatorio(16);
    var iv = aleatorio(12);
    return derivarBits(senha, sal, 256).then(function (bits) {
      return crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["encrypt"]);
    }).then(function (chave) {
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, chave, new TextEncoder().encode(textoPuro));
    }).then(function (buf) {
      return { sal: bytesParaBase64Url(sal), iv: bytesParaBase64Url(iv), dados: bytesParaBase64Url(new Uint8Array(buf)) };
    });
  }

  function decifrarComSenha(senha, pacote) {
    return derivarBits(senha, base64UrlParaBytes(pacote.sal), 256).then(function (bits) {
      return crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["decrypt"]);
    }).then(function (chave) {
      return crypto.subtle.decrypt(
        { name: "AES-GCM", iv: base64UrlParaBytes(pacote.iv) }, chave, base64UrlParaBytes(pacote.dados));
    }).then(function (buf) { return new TextDecoder().decode(buf); });
  }

  /* ---------- TOTP (RFC 6238) ---------- */

  var BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  function base32Codificar(bytes) {
    var bits = 0, valor = 0, saida = "";
    bytes.forEach(function (b) {
      valor = (valor << 8) | b;
      bits += 8;
      while (bits >= 5) {
        saida += BASE32[(valor >>> (bits - 5)) & 31];
        bits -= 5;
      }
    });
    if (bits > 0) saida += BASE32[(valor << (5 - bits)) & 31];
    return saida;
  }

  function base32Decodificar(texto) {
    var limpo = String(texto).toUpperCase().replace(/[^A-Z2-7]/g, "");
    var bits = 0, valor = 0, saida = [];
    for (var i = 0; i < limpo.length; i++) {
      valor = (valor << 5) | BASE32.indexOf(limpo[i]);
      bits += 5;
      if (bits >= 8) {
        saida.push((valor >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    return new Uint8Array(saida);
  }

  function codigoTotp(segredoBase32, instanteMs) {
    var contador = Math.floor(instanteMs / 30000);
    var mensagem = new Uint8Array(8);
    var resto = contador;
    for (var i = 7; i >= 0; i--) {
      mensagem[i] = resto & 255;
      resto = Math.floor(resto / 256);
    }
    return crypto.subtle.importKey("raw", base32Decodificar(segredoBase32),
      { name: "HMAC", hash: "SHA-1" }, false, ["sign"])
      .then(function (chave) { return crypto.subtle.sign("HMAC", chave, mensagem); })
      .then(function (buf) {
        var h = new Uint8Array(buf);
        var desloc = h[h.length - 1] & 15;
        var numero = ((h[desloc] & 127) << 24) | (h[desloc + 1] << 16) |
          (h[desloc + 2] << 8) | h[desloc + 3];
        return String(numero % 1000000).padStart(6, "0");
      });
  }

  function conferirTotp(segredoBase32, codigo, instanteMs) {
    var limpo = String(codigo || "").replace(/\D/g, "");
    if (limpo.length !== 6) return Promise.resolve(false);
    var passos = [-30000, 0, 30000];
    return Promise.all(passos.map(function (d) {
      return codigoTotp(segredoBase32, instanteMs + d);
    })).then(function (codigos) {
      return codigos.some(function (c) { return iguais(c, limpo); });
    });
  }

  function gerarCodigosRecuperacao() {
    var alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var codigos = [];
    for (var i = 0; i < 8; i++) {
      var bytes = aleatorio(8);
      var texto = "";
      bytes.forEach(function (b) { texto += alfabeto[b % alfabeto.length]; });
      codigos.push(texto.slice(0, 4) + "-" + texto.slice(4));
    }
    return codigos;
  }

  function normalizarRecuperacao(codigo) {
    return String(codigo || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  /* ---------- sessão ---------- */

  function sessaoExpirada(sessao, agora) {
    if (!sessao) return true;
    if (agora - sessao.criadaEm > SESSAO_MAX_MS) return true;
    return agora - sessao.ultimaAtividade > INATIVIDADE_MS;
  }

  var api = {
    avaliarSenha: avaliarSenha,
    hashSenha: hashSenha,
    sha256Hex: sha256Hex,
    cifrarComSenha: cifrarComSenha,
    decifrarComSenha: decifrarComSenha,
    base32Codificar: base32Codificar,
    base32Decodificar: base32Decodificar,
    codigoTotp: codigoTotp,
    conferirTotp: conferirTotp,
    gerarCodigosRecuperacao: gerarCodigosRecuperacao,
    normalizarRecuperacao: normalizarRecuperacao,
    sessaoExpirada: sessaoExpirada,
    INATIVIDADE_MS: INATIVIDADE_MS
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  if (typeof document === "undefined") return;

  /* ---------- interface da área do dono ---------- */

  function iniciar() {
    var secao = document.getElementById("area-dono");
    if (!secao) return;
    var slug = secao.getAttribute("data-negocio") || "demo";
    var nomeNegocio = secao.getAttribute("data-nome") || "Área do dono";
    var protegerId = secao.getAttribute("data-proteger") || "";
    var CHAVE_CRED = slug + "-dono-credencial-demo";
    var CHAVE_LOG = slug + "-dono-acessos-demo";
    var CHAVE_EPOCA = slug + "-dono-epoca-demo";
    var CHAVE_SESSAO = slug + "-dono-sessao-demo";
    var corpo = secao.querySelector("[data-seguranca-corpo]");
    if (!corpo) return;

    var senhaDaSessao = null; /* só em memória, para cifrar/decifrar o segredo do autenticador */
    var pendenteTotp = null;
    var temporizador = null;

    function ler(chave, padrao) {
      try {
        var bruto = localStorage.getItem(chave);
        return bruto ? JSON.parse(bruto) : padrao;
      } catch (e) { return padrao; }
    }
    function gravar(chave, valor) {
      try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* segue sem persistir */ }
    }
    function credencial() { return ler(CHAVE_CRED, null); }
    function epoca() { return ler(CHAVE_EPOCA, 1); }

    function aparelho() {
      var ua = navigator.userAgent || "";
      if (/Android/i.test(ua)) return "Android";
      if (/iPhone|iPad/i.test(ua)) return "iPhone/iPad";
      if (/Windows/i.test(ua)) return "Windows";
      if (/Macintosh/i.test(ua)) return "Mac";
      if (/Linux/i.test(ua)) return "Linux";
      return "navegador";
    }

    function registrar(evento) {
      var log = ler(CHAVE_LOG, []);
      log.unshift({ quando: new Date().toISOString(), evento: evento, aparelho: aparelho() });
      gravar(CHAVE_LOG, log.slice(0, 30));
    }

    function sessaoAtual() {
      try {
        var bruto = sessionStorage.getItem(CHAVE_SESSAO);
        if (!bruto) return null;
        var sessao = JSON.parse(bruto);
        if (sessao.epoca !== epoca() || sessaoExpirada(sessao, Date.now())) {
          sessionStorage.removeItem(CHAVE_SESSAO);
          return null;
        }
        return sessao;
      } catch (e) { return null; }
    }

    function abrirSessao() {
      var agora = Date.now();
      sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({
        token: bytesParaBase64Url(aleatorio(24)),
        epoca: epoca(),
        criadaEm: agora,
        ultimaAtividade: agora
      }));
    }

    function fecharSessao(motivo) {
      sessionStorage.removeItem(CHAVE_SESSAO);
      senhaDaSessao = null;
      pendenteTotp = null;
      if (motivo) registrar(motivo);
      aplicarProtecao();
      renderizar();
    }

    function aplicarProtecao() {
      if (!protegerId) return;
      var alvo = document.getElementById(protegerId);
      if (!alvo) return;
      var logado = !!sessaoAtual();
      var painel = alvo.querySelector(".meu-dia-painel") || alvo;
      var aviso = alvo.querySelector("[data-protecao-aviso]");
      if (!logado && !aviso) {
        aviso = document.createElement("div");
        aviso.className = "seg-protecao-aviso";
        aviso.setAttribute("data-protecao-aviso", "");
        aviso.innerHTML = "<p><strong>🔒 Área protegida.</strong> Faturamento, agenda do profissional e estoque " +
          "só aparecem depois do login do dono, mais abaixo nesta página. " +
          "Nesta demonstração, crie uma senha de teste só neste aparelho para ver como funciona.</p>" +
          '<p><a class="seg-botao seg-botao-principal" href="#area-dono">Ir para o login do dono</a></p>';
        painel.parentNode.insertBefore(aviso, painel);
      }
      if (aviso) aviso.hidden = logado;
      painel.hidden = !logado;
      painel.setAttribute("aria-hidden", logado ? "false" : "true");
    }

    function escapar(texto) {
      return String(texto).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function campoSenha(id, rotulo, autocomplete) {
      return '<label class="seg-campo">' + rotulo +
        '<input type="password" id="' + id + '" autocomplete="' + autocomplete + '" required></label>';
    }

    function erro(texto) {
      var el = corpo.querySelector("[data-seg-erro]");
      if (el) { el.textContent = texto; el.hidden = !texto; }
    }

    function verificarSenha(senha) {
      var cred = credencial();
      if (!cred) return Promise.resolve(false);
      return hashSenha(senha, base64UrlParaBytes(cred.sal)).then(function (hash) {
        return iguais(hash, cred.hash);
      });
    }

    function registrarFalha() {
      var cred = credencial();
      if (!cred) return;
      cred.falhas = (cred.falhas || 0) + 1;
      if (cred.falhas >= MAX_FALHAS) {
        cred.bloqueadoAte = Date.now() + BLOQUEIO_MS;
        cred.falhas = 0;
        registrar("Bloqueio temporário após tentativas erradas");
      }
      gravar(CHAVE_CRED, cred);
    }

    function bloqueado() {
      var cred = credencial();
      return cred && cred.bloqueadoAte && cred.bloqueadoAte > Date.now()
        ? Math.ceil((cred.bloqueadoAte - Date.now()) / 60000) : 0;
    }

    /* ----- telas ----- */

    function telaCriarSenha() {
      corpo.innerHTML =
        '<p class="seg-texto">Primeiro acesso neste aparelho: crie a senha do dono para testar. ' +
        'Ela fica guardada só neste navegador, como hash com sal — nunca em texto puro. ' +
        'Num projeto real, o login roda no servidor e vale em todos os aparelhos do dono.</p>' +
        '<form data-seg-form="criar">' +
        campoSenha("seg-nova-senha", "Nova senha do dono", "new-password") +
        '<div class="seg-forca" aria-hidden="true"><span data-seg-forca></span></div>' +
        '<p class="seg-ajuda" data-seg-ajuda>Use pelo menos 12 caracteres, com maiúscula, minúscula, número e símbolo. ' +
        'Nada de senha comum, sequência óbvia ou nome do negócio.</p>' +
        campoSenha("seg-confirmar-senha", "Repita a senha", "new-password") +
        '<p class="seg-erro" data-seg-erro role="alert" hidden></p>' +
        '<button type="submit" class="seg-botao seg-botao-principal">Criar senha e entrar</button>' +
        "</form>" + blocoPagamento();
      var entrada = corpo.querySelector("#seg-nova-senha");
      entrada.addEventListener("input", function () {
        var avaliacao = avaliarSenha(entrada.value, [nomeNegocio, slug]);
        var barra = corpo.querySelector("[data-seg-forca]");
        barra.style.width = (avaliacao.forca * 20) + "%";
        barra.className = avaliacao.ok ? "seg-forca-ok" : "";
        corpo.querySelector("[data-seg-ajuda]").textContent = entrada.value
          ? (avaliacao.ok ? "Senha forte. Guarde bem: ela protege a área do dono."
            : "Ainda falta: " + avaliacao.problemas.join(", ") + ".")
          : "Use pelo menos 12 caracteres, com maiúscula, minúscula, número e símbolo.";
      });
      corpo.querySelector("form").addEventListener("submit", function (evento) {
        evento.preventDefault();
        var senha = entrada.value;
        var confirmacao = corpo.querySelector("#seg-confirmar-senha").value;
        var avaliacao = avaliarSenha(senha, [nomeNegocio, slug]);
        if (!avaliacao.ok) { erro("Senha fraca: falta " + avaliacao.problemas.join(", ") + "."); return; }
        if (senha !== confirmacao) { erro("As senhas não conferem. Digite a mesma senha nos dois campos."); return; }
        var sal = aleatorio(16);
        hashSenha(senha, sal).then(function (hash) {
          gravar(CHAVE_CRED, {
            sal: bytesParaBase64Url(sal), hash: hash,
            criadoEm: new Date().toISOString(), falhas: 0, bloqueadoAte: 0, totp: null
          });
          senhaDaSessao = senha;
          registrar("Senha do dono criada neste aparelho");
          abrirSessao();
          aplicarProtecao();
          renderizar();
        });
      });
    }

    function telaLogin() {
      var minutos = bloqueado();
      corpo.innerHTML =
        '<p class="seg-texto">Entre com a senha do dono para ver a área protegida. ' +
        'A sessão expira após 15 minutos sem uso.</p>' +
        '<form data-seg-form="login">' +
        campoSenha("seg-senha", "Senha do dono", "current-password") +
        '<p class="seg-erro" data-seg-erro role="alert" hidden></p>' +
        '<button type="submit" class="seg-botao seg-botao-principal"' + (minutos ? " disabled" : "") + ">Entrar</button>" +
        (minutos ? '<p class="seg-ajuda">Muitas tentativas erradas. Tente de novo em ' + minutos + " min.</p>" : "") +
        "</form>" +
        '<button type="button" class="seg-link" data-seg-redefinir>Esqueci a senha de teste — redefinir acesso demonstrativo neste aparelho</button>' +
        blocoPagamento();
      corpo.querySelector("[data-seg-redefinir]").addEventListener("click", function () {
        if (!window.confirm("Apagar a senha de teste e o registro de acessos deste aparelho? " +
          "Num projeto real, a recuperação é feita pelo servidor, com confirmação no e-mail do dono.")) return;
        localStorage.removeItem(CHAVE_CRED);
        localStorage.removeItem(CHAVE_LOG);
        gravar(CHAVE_EPOCA, epoca() + 1);
        fecharSessao(null);
      });
      corpo.querySelector("form").addEventListener("submit", function (evento) {
        evento.preventDefault();
        if (bloqueado()) { renderizar(); return; }
        var senha = corpo.querySelector("#seg-senha").value;
        verificarSenha(senha).then(function (ok) {
          if (!ok) {
            registrarFalha();
            registrar("Tentativa de login recusada");
            erro(bloqueado()
              ? "Muitas tentativas erradas. Acesso bloqueado por alguns minutos."
              : "Senha incorreta. Confira e tente de novo.");
            if (bloqueado()) renderizar();
            return;
          }
          var cred = credencial();
          cred.falhas = 0;
          gravar(CHAVE_CRED, cred);
          senhaDaSessao = senha;
          if (cred.totp) { telaCodigo(); return; }
          registrar("Login do dono");
          abrirSessao();
          aplicarProtecao();
          renderizar();
        });
      });
    }

    function telaCodigo() {
      corpo.innerHTML =
        '<p class="seg-texto"><strong>Verificação em duas etapas.</strong> Digite o código de 6 dígitos ' +
        'do aplicativo autenticador — ou um código de recuperação, se perdeu o celular.</p>' +
        '<form data-seg-form="codigo">' +
        '<label class="seg-campo">Código do autenticador ou de recuperação' +
        '<input type="text" id="seg-codigo" inputmode="numeric" autocomplete="one-time-code" required></label>' +
        '<p class="seg-erro" data-seg-erro role="alert" hidden></p>' +
        '<button type="submit" class="seg-botao seg-botao-principal">Confirmar e entrar</button>' +
        '<button type="button" class="seg-link" data-seg-voltar>Voltar</button>' +
        "</form>" + blocoPagamento();
      corpo.querySelector("[data-seg-voltar]").addEventListener("click", function () {
        senhaDaSessao = null;
        renderizar();
      });
      corpo.querySelector("form").addEventListener("submit", function (evento) {
        evento.preventDefault();
        if (bloqueado()) { erro("Acesso bloqueado por alguns minutos após tentativas erradas."); return; }
        var codigo = corpo.querySelector("#seg-codigo").value;
        var cred = credencial();
        decifrarComSenha(senhaDaSessao, cred.totp.pacote).then(function (segredo) {
          return conferirTotp(segredo, codigo, Date.now());
        }).then(function (okTotp) {
          if (okTotp) return true;
          return sha256Hex(normalizarRecuperacao(codigo)).then(function (hash) {
            var indice = (cred.totp.recuperacao || []).indexOf(hash);
            if (indice === -1) return false;
            cred.totp.recuperacao.splice(indice, 1);
            gravar(CHAVE_CRED, cred);
            registrar("Login com código de recuperação (restam " + cred.totp.recuperacao.length + ")");
            return true;
          });
        }).then(function (ok) {
          if (!ok) {
            registrarFalha();
            registrar("Código de duas etapas recusado");
            erro("Código incorreto ou vencido. Confira o relógio do celular e tente de novo.");
            return;
          }
          registrar("Login do dono com duas etapas");
          abrirSessao();
          aplicarProtecao();
          renderizar();
        }).catch(function () {
          erro("Não foi possível conferir o código neste aparelho. Tente de novo.");
        });
      });
    }

    function blocoPagamento() {
      return '<div class="seg-pagamento">' +
        "<h3>Pagamento sem guardar cartão</h3>" +
        "<p>Esta página <strong>nunca pede nem guarda</strong> número, validade ou CVV de cartão. " +
        "Num site real, o cliente paga pelo <strong>Pix do negócio</strong> ou pelo <strong>link seguro da operadora " +
        "de pagamento</strong> (ex.: PagBank ou InfinitePay): os dados do cartão ficam só com a operadora, " +
        "e o dinheiro cai na conta cadastrada nela — trocar o destino exige entrar na conta da operadora, " +
        "protegida com duas etapas. Preço à vista, parcelas e taxa aparecem antes de confirmar.</p></div>";
    }

    function listaAcessos() {
      var log = ler(CHAVE_LOG, []);
      if (!log.length) return '<p class="seg-ajuda">Nenhum acesso registrado ainda neste aparelho.</p>';
      return '<ul class="seg-acessos">' + log.slice(0, 10).map(function (item) {
        var quando = new Date(item.quando).toLocaleString("pt-BR");
        return "<li><span>" + escapar(item.evento) + "</span><small>" +
          escapar(quando) + " · " + escapar(item.aparelho) + "</small></li>";
      }).join("") + "</ul>";
    }

    function telaPainel() {
      var cred = credencial();
      var sessao = sessaoAtual();
      var restante = sessao
        ? Math.max(0, Math.ceil((INATIVIDADE_MS - (Date.now() - sessao.ultimaAtividade)) / 60000))
        : 0;
      corpo.innerHTML =
        '<p class="seg-texto"><strong>Você está na área do dono.</strong> Sessão ativa neste aparelho; ' +
        'ela expira após 15 minutos sem uso (faltam cerca de <span data-seg-restante>' + restante + "</span> min).</p>" +
        '<div class="seg-acoes">' +
        '<button type="button" class="seg-botao" data-seg-sair>Sair</button>' +
        '<button type="button" class="seg-botao seg-botao-perigo" data-seg-desconectar-todos>Desconectar de todos os aparelhos</button>' +
        "</div>" +
        '<div class="seg-bloco"><h3>Verificação em duas etapas</h3>' +
        (cred && cred.totp
          ? '<p class="seg-texto">Ativa: além da senha, o login pede o código do aplicativo autenticador. ' +
            "Códigos de recuperação restantes: " + (cred.totp.recuperacao || []).length + ".</p>" +
            '<form data-seg-form="desativar-totp">' +
            campoSenha("seg-senha-desativar", "Senha atual", "current-password") +
            '<label class="seg-campo">Código do autenticador<input type="text" id="seg-codigo-desativar" inputmode="numeric" autocomplete="one-time-code" required></label>' +
            '<button type="submit" class="seg-botao">Desativar duas etapas</button></form>'
          : '<p class="seg-texto">Recomendado: além da senha, o login passa a pedir um código de aplicativo ' +
            "autenticador (Google Authenticator, Authy e similares). Mesmo com a senha, ninguém entra sem o celular do dono.</p>" +
            '<div data-seg-totp-area><button type="button" class="seg-botao seg-botao-principal" data-seg-ativar-totp>Ativar duas etapas</button></div>') +
        "</div>" +
        '<div class="seg-bloco"><h3>Trocar a senha</h3>' +
        '<form data-seg-form="trocar-senha">' +
        campoSenha("seg-senha-atual", "Senha atual", "current-password") +
        campoSenha("seg-senha-nova", "Nova senha forte", "new-password") +
        campoSenha("seg-senha-nova-2", "Repita a nova senha", "new-password") +
        '<button type="submit" class="seg-botao">Trocar senha</button></form></div>' +
        '<p class="seg-erro" data-seg-erro role="alert" hidden></p>' +
        '<p class="seg-sucesso" data-seg-sucesso role="status" hidden></p>' +
        '<div class="seg-bloco"><h3>Registro de acessos</h3>' + listaAcessos() +
        '<p class="seg-ajuda">Nesta demonstração o registro fica neste navegador. Num projeto real, fica no servidor, ' +
        "com aviso ao dono em login novo.</p></div>" +
        blocoPagamento();

      function sucesso(texto) {
        var el = corpo.querySelector("[data-seg-sucesso]");
        el.textContent = texto;
        el.hidden = false;
      }

      corpo.querySelector("[data-seg-sair]").addEventListener("click", function () {
        fecharSessao("Logout do dono");
      });
      corpo.querySelector("[data-seg-desconectar-todos]").addEventListener("click", function () {
        gravar(CHAVE_EPOCA, epoca() + 1);
        registrar("Desconectado de todos os aparelhos");
        fecharSessao(null);
      });

      var botaoAtivar = corpo.querySelector("[data-seg-ativar-totp]");
      if (botaoAtivar) {
        botaoAtivar.addEventListener("click", function () {
          pendenteTotp = base32Codificar(aleatorio(20));
          var agrupado = pendenteTotp.replace(/(.{4})/g, "$1 ").trim();
          var link = "otpauth://totp/" + encodeURIComponent(nomeNegocio + " (dono)") +
            "?secret=" + pendenteTotp + "&issuer=" + encodeURIComponent(nomeNegocio) +
            "&digits=6&period=30";
          corpo.querySelector("[data-seg-totp-area]").innerHTML =
            '<p class="seg-texto">No aplicativo autenticador, adicione uma conta com esta chave ' +
            "(ou toque no link, se estiver no celular):</p>" +
            '<p class="seg-chave">' + escapar(agrupado) + "</p>" +
            '<p><a class="seg-link" href="' + escapar(link) + '">Abrir no aplicativo autenticador</a></p>' +
            '<form data-seg-form="confirmar-totp">' +
            campoSenha("seg-senha-totp", "Senha atual", "current-password") +
            '<label class="seg-campo">Código de 6 dígitos do aplicativo' +
            '<input type="text" id="seg-codigo-totp" inputmode="numeric" autocomplete="one-time-code" required></label>' +
            '<button type="submit" class="seg-botao seg-botao-principal">Confirmar e ativar</button></form>';
          corpo.querySelector('[data-seg-form="confirmar-totp"]').addEventListener("submit", function (evento) {
            evento.preventDefault();
            var senha = corpo.querySelector("#seg-senha-totp").value;
            var codigo = corpo.querySelector("#seg-codigo-totp").value;
            verificarSenha(senha).then(function (okSenha) {
              if (!okSenha) { erro("Senha atual incorreta."); return null; }
              return conferirTotp(pendenteTotp, codigo, Date.now());
            }).then(function (okCodigo) {
              if (okCodigo === null) return null;
              if (!okCodigo) { erro("Código incorreto. Confira a chave no aplicativo e tente de novo."); return null; }
              var codigos = gerarCodigosRecuperacao();
              return Promise.all(codigos.map(function (c) {
                return sha256Hex(normalizarRecuperacao(c));
              })).then(function (hashes) {
                return cifrarComSenha(senha, pendenteTotp).then(function (pacote) {
                  var atual = credencial();
                  atual.totp = { pacote: pacote, recuperacao: hashes, ativadoEm: new Date().toISOString() };
                  gravar(CHAVE_CRED, atual);
                  senhaDaSessao = senha;
                  pendenteTotp = null;
                  registrar("Verificação em duas etapas ativada");
                  renderizar();
                  var area = corpo.querySelector("[data-seg-sucesso]");
                  area.innerHTML = "<strong>Duas etapas ativadas.</strong> Guarde estes códigos de recuperação " +
                    "em lugar seguro — cada um vale uma vez e eles não aparecem de novo:<br>" +
                    codigos.map(escapar).join(" · ");
                  area.hidden = false;
                });
              });
            });
          });
        });
      }

      var formDesativar = corpo.querySelector('[data-seg-form="desativar-totp"]');
      if (formDesativar) {
        formDesativar.addEventListener("submit", function (evento) {
          evento.preventDefault();
          var senha = corpo.querySelector("#seg-senha-desativar").value;
          var codigo = corpo.querySelector("#seg-codigo-desativar").value;
          var atual = credencial();
          verificarSenha(senha).then(function (okSenha) {
            if (!okSenha) { erro("Senha atual incorreta."); return null; }
            return decifrarComSenha(senha, atual.totp.pacote).then(function (segredo) {
              return conferirTotp(segredo, codigo, Date.now());
            });
          }).then(function (okCodigo) {
            if (okCodigo === null) return;
            if (!okCodigo) { erro("Código incorreto."); return; }
            atual.totp = null;
            gravar(CHAVE_CRED, atual);
            registrar("Verificação em duas etapas desativada");
            renderizar();
          }).catch(function () { erro("Não foi possível conferir o código."); });
        });
      }

      corpo.querySelector('[data-seg-form="trocar-senha"]').addEventListener("submit", function (evento) {
        evento.preventDefault();
        var atualSenha = corpo.querySelector("#seg-senha-atual").value;
        var nova = corpo.querySelector("#seg-senha-nova").value;
        var nova2 = corpo.querySelector("#seg-senha-nova-2").value;
        var avaliacao = avaliarSenha(nova, [nomeNegocio, slug]);
        if (!avaliacao.ok) { erro("Nova senha fraca: falta " + avaliacao.problemas.join(", ") + "."); return; }
        if (nova !== nova2) { erro("As novas senhas não conferem."); return; }
        verificarSenha(atualSenha).then(function (ok) {
          if (!ok) { erro("Senha atual incorreta."); return null; }
          var atual = credencial();
          var sal = aleatorio(16);
          return hashSenha(nova, sal).then(function (hash) {
            var trabalho = Promise.resolve();
            if (atual.totp) {
              trabalho = decifrarComSenha(atualSenha, atual.totp.pacote).then(function (segredo) {
                return cifrarComSenha(nova, segredo);
              }).then(function (pacote) { atual.totp.pacote = pacote; });
            }
            return trabalho.then(function () {
              atual.sal = bytesParaBase64Url(sal);
              atual.hash = hash;
              gravar(CHAVE_CRED, atual);
              gravar(CHAVE_EPOCA, epoca() + 1); /* encerra sessões de outros aparelhos */
              senhaDaSessao = nova;
              registrar("Senha do dono trocada; outras sessões encerradas");
              abrirSessao();
              renderizar();
              sucesso("Senha trocada. Sessões de outros aparelhos foram encerradas.");
            });
          });
        });
      });
    }

    function renderizar() {
      if (!credencial()) telaCriarSenha();
      else if (sessaoAtual()) telaPainel();
      else telaLogin();
    }

    /* inatividade: qualquer uso renova; parado, a sessão cai sozinha */
    var ultimoToque = 0;
    ["click", "keydown", "touchstart", "scroll"].forEach(function (tipo) {
      document.addEventListener(tipo, function () {
        var agora = Date.now();
        if (agora - ultimoToque < 5000) return;
        ultimoToque = agora;
        var sessao = sessaoAtual();
        if (!sessao) return;
        sessao.ultimaAtividade = agora;
        sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
      }, { passive: true });
    });

    if (temporizador) clearInterval(temporizador);
    temporizador = setInterval(function () {
      var tinha = false;
      try { tinha = !!sessionStorage.getItem(CHAVE_SESSAO); } catch (e) { tinha = false; }
      if (tinha && !sessaoAtual()) {
        registrar("Sessão expirada por inatividade");
        senhaDaSessao = null;
        aplicarProtecao();
        renderizar();
        return;
      }
      var sessao = sessaoAtual();
      var rotulo = corpo.querySelector("[data-seg-restante]");
      if (sessao && rotulo) {
        rotulo.textContent = Math.max(0,
          Math.ceil((INATIVIDADE_MS - (Date.now() - sessao.ultimaAtividade)) / 60000));
      }
    }, 15000);

    aplicarProtecao();
    renderizar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
