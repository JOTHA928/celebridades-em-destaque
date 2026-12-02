
const ADMIN_PAGE = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Administração - Celebridades em Destaque</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#1e293b}
header{background:#123b70;color:white;padding:20px}
header h1{margin:0;font-size:22px}
main{max-width:950px;margin:25px auto;padding:15px}
.card{background:white;padding:22px;border-radius:10px;margin-bottom:20px;box-shadow:0 2px 8px #00000010}
h2{margin-top:0;color:#123b70}
input,textarea,select{width:100%;padding:12px;margin:7px 0 15px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px}
textarea{min-height:220px}
button{background:#1456a0;color:white;border:0;border-radius:6px;padding:12px 18px;cursor:pointer;margin:4px}
button.secondary{background:#64748b}
button.danger{background:#b42318}
.post{border-top:1px solid #ddd;padding:14px 0}
.post strong{display:block;margin-bottom:7px}
#app{display:none}
#message,#loginMessage{margin:12px 0;color:#1456a0}
</style>
</head>
<body>
<header><h1>Celebridades em Destaque — Administração</h1></header>
<main>

<section class="card" id="login">
<h2>Entrar no painel</h2>
<form id="loginForm">
<label>Nome de usuário</label>
<input id="username" type="text" autocomplete="username" required>
<label>Senha</label>
<input id="password" type="password" autocomplete="current-password" required>
<button type="submit">Entrar</button>
</form>
<div id="loginMessage"></div>
</section>

<div id="app">
<section class="card">
<h2 id="formTitle">Publicar notícia</h2>
<form id="postForm">
<input type="hidden" id="postId">
<label>Título da notícia</label>
<input id="title" required>
<label>Categoria</label>
<select id="category">
<option>Celebridades</option>
<option>Atualidades</option>
<option>Mundo</option>
<option>Mídias Sociais</option>
<option>Reflexões</option>
<option>Beleza</option>
<option>Entretenimento</option>
</select>
<label>Endereço da imagem (URL)</label>
<input id="image" type="url" placeholder="https://...">
<label>Resumo da notícia</label>
<textarea id="excerpt" style="min-height:90px"></textarea>
<label>Conteúdo completo</label>
<textarea id="content" required></textarea>
<label>Status</label>
<select id="status">
<option value="published">Publicar agora</option>
<option value="draft">Salvar como rascunho</option>
</select>
<button type="submit">Salvar notícia</button>
<button type="button" class="secondary" onclick="resetForm()">Limpar formulário</button>
</form>
<div id="message"></div>
</section>

<section class="card">
<h2>Notícias cadastradas</h2>
<div id="posts">Carregando...</div>
<button class="secondary" onclick="logout()">Sair do painel</button>
</section>
</div>
</main>

<script>
const $ = id => document.getElementById(id);

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({
    error: 'Resposta inválida do servidor.'
  }));

  if (!response.ok) {
    throw new Error(data.error || 'Ocorreu um erro.');
  }

  return data;
}

async function checkLogin() {
  try {
    await api('/api/me');
    $('login').style.display = 'none';
    $('app').style.display = 'block';
    loadPosts();
    return true;
  } catch (error) {
    $('login').style.display = 'block';
    $('app').style.display = 'none';
    return false;
  }
}

$('loginForm').onsubmit = async event => {
  event.preventDefault();
  $('loginMessage').textContent = 'Verificando acesso...';

  try {
    await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        username: $('username').value.trim(),
        password: $('password').value
      })
    });

    $('password').value = '';
    const entered = await checkLogin();

    if (entered) {
      $('loginMessage').textContent = '';
    } else {
      $('loginMessage').textContent = 'Não foi possível iniciar a sessão. Tente entrar novamente.';
    }
  } catch (error) {
    $('loginMessage').textContent = error.message;
  }
};

async function loadPosts() {
  try {
    const data = await api('/api/posts');

    $('posts').innerHTML = data.posts.length
      ? data.posts.map(post =>
        '<div class="post">' +
        '<strong>' + esc(post.title) + '</strong>' +
        '<small>' + esc(post.category || 'Sem categoria') +
        ' — ' + (post.status === 'published' ? 'Publicado' : 'Rascunho') +
        '</small><br>' +
        '<button onclick="editPost(' + post.id + ')">Editar</button>' +
        '<button class="danger" onclick="deletePost(' + post.id + ')">Excluir</button>' +
        '</div>'
      ).join('')
      : 'Nenhuma notícia cadastrada.';
  } catch (error) {
    $('posts').textContent = error.message;
  }
}

function esc(value) {
  return String(value || '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function resetForm() {
  $('postForm').reset();
  $('postId').value = '';
  $('formTitle').textContent = 'Publicar notícia';
}

$('postForm').onsubmit = async event => {
  event.preventDefault();

  const id = $('postId').value;

  const post = {
    title: $('title').value,
    category: $('category').value,
    image_url: $('image').value,
    excerpt: $('excerpt').value,
    content: $('content').value,
    status: $('status').value
  };

  try {
    await api(
      id ? '/api/posts/' + id : '/api/posts',
      {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(post)
      }
    );

    $('message').textContent = 'Notícia salva com sucesso!';
    resetForm();
    loadPosts();
  } catch (error) {
    $('message').textContent = error.message;
  }
};

async function editPost(id) {
  try {
    const data = await api('/api/posts');
    const post = data.posts.find(item => item.id === id);

    if (!post) return;

    $('postId').value = post.id;
    $('title').value = post.title;
    $('category').value = post.category || 'Celebridades';
    $('image').value = post.image_url || '';
    $('excerpt').value = post.excerpt || '';
    $('content').value = post.content;
    $('status').value = post.status;

    $('formTitle').textContent = 'Editar notícia';
    window.scrollTo(0, 0);
  } catch (error) {
    $('message').textContent = error.message;
  }
}

async function deletePost(id) {
  if (!confirm('Deseja realmente excluir esta notícia?')) return;

  try {
    await api('/api/posts/' + id, { method: 'DELETE' });
    loadPosts();
  } catch (error) {
    $('message').textContent = error.message;
  }
}

async function logout() {
  document.cookie = 'ced_session=; Max-Age=0; path=/';
  try {
    await fetch('/api/logout', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store'
    });
  } finally {
    location.replace('/admin?logout=' + Date.now());
  }
}

checkLogin();
</script>
</body>
</html>`;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return atob(padded);
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return base64url(new Uint8Array(signature));
}

async function authenticated(request, env) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/ced_session=([^;]+)/);

  if (!match || !env.ADMIN_PASSWORD || !env.ADMIN_USERNAME) {
    return false;
  }

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  const expected = await sign(parts[0], env.ADMIN_PASSWORD);

  if (expected !== parts[1]) return false;

  try {
    const payload = JSON.parse(decodeBase64url(parts[0]));

    return (
      payload.exp > Date.now() &&
      payload.username === env.ADMIN_USERNAME
    );
  } catch {
    return false;
  }
}

function cookieHeader(value, maxAge) {
  return `ced_session=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function slugify(text) {
  return text.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90) + "-" + Date.now().toString(36);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (path === "/admin" || path === "/admin/") {
      return new Response(ADMIN_PAGE, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    if (path.startsWith("/api/")) {
      if (!env.DB) {
        return json({ error: "Banco de dados D1 não conectado." }, 503);
      }

      if (path === "/api/login" && method === "POST") {
        const body = await request.json().catch(() => ({}));

        if (
          !env.ADMIN_USERNAME ||
          !env.ADMIN_PASSWORD ||
          body.username !== env.ADMIN_USERNAME ||
          body.password !== env.ADMIN_PASSWORD
        ) {
          return json({ error: "Usuário ou senha incorretos." }, 401);
        }

        const payload = base64url(
          new TextEncoder().encode(JSON.stringify({
            username: env.ADMIN_USERNAME,
            exp: Date.now() + 8 * 60 * 60 * 1000
          }))
        );

        const token = payload + "." + await sign(payload, env.ADMIN_PASSWORD);

        return json(
          { ok: true },
          200,
          { "Set-Cookie": cookieHeader(token, 8 * 60 * 60) }
        );
      }

      if (path === "/api/logout" && method === "POST") {
        return json(
          { ok: true },
          200,
          { "Set-Cookie": cookieHeader("", 0) }
        );
      }

      if (path === "/api/me" && method === "GET") {
        return authenticated(request, env)
          ? json({ ok: true })
          : json({ error: "Sessão não autenticada." }, 401);
      }

      const isAdmin = await authenticated(request, env);
      const idMatch = path.match(/^\/api\/posts\/(\d+)$/);

      if (path === "/api/posts" && method === "GET") {
        const posts = isAdmin
          ? await env.DB.prepare(
              "SELECT * FROM posts ORDER BY created_at DESC"
            ).all()
          : await env.DB.prepare(
              "SELECT * FROM posts WHERE status = 'published' ORDER BY created_at DESC"
            ).all();

        return json({ posts: posts.results || [] });
      }

      if (!isAdmin) {
        return json({ error: "Acesso não autorizado. Entre novamente." }, 401);
      }

      if (path === "/api/posts" && method === "POST") {
        const post = await request.json();

        if (!post.title || !post.content) {
          return json({ error: "Título e conteúdo são obrigatórios." }, 400);
        }

        const result = await env.DB.prepare(
          "INSERT INTO posts (title, slug, excerpt, content, image_url, category, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        ).bind(
          post.title,
          slugify(post.title),
          post.excerpt || "",
          post.content,
          post.image_url || "",
          post.category || "",
          post.status === "draft" ? "draft" : "published"
        ).run();

        return json({ ok: true, id: result.meta.last_row_id });
      }

      if (idMatch && method === "PUT") {
        const post = await request.json();

        if (!post.title || !post.content) {
          return json({ error: "Título e conteúdo são obrigatórios." }, 400);
        }

        await env.DB.prepare(
          "UPDATE posts SET title=?, excerpt=?, content=?, image_url=?, category=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?"
        ).bind(
          post.title,
          post.excerpt || "",
          post.content,
          post.image_url || "",
          post.category || "",
          post.status === "draft" ? "draft" : "published",
          Number(idMatch[1])
        ).run();

        return json({ ok: true });
      }

      if (idMatch && method === "DELETE") {
        await env.DB.prepare(
          "DELETE FROM posts WHERE id=?"
        ).bind(Number(idMatch[1])).run();

        return json({ ok: true });
      }

      return json({ error: "Rota não encontrada." }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
