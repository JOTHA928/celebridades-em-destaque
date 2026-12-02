
const ADMIN_PAGE = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Celebridades em Destaque — Administração</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f1f5f9;color:#172554;font-family:Arial,sans-serif}
header{background:#123d75;color:white;padding:22px;text-align:center}
main{max-width:950px;margin:25px auto;padding:15px}
.card{background:white;padding:22px;margin-bottom:20px;border-radius:10px;box-shadow:0 2px 10px #00000010}
h1{font-size:25px;margin:0}
h2{font-size:20px;margin-top:0}
label{display:block;font-weight:bold;margin:14px 0 6px}
input,textarea,select{width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px}
textarea{min-height:130px;resize:vertical}
button{background:#1456a0;color:white;border:0;border-radius:6px;padding:12px 18px;margin:12px 5px 0 0;cursor:pointer;font-size:15px}
button.secondary{background:#64748b}
button.danger{background:#b91c1c}
.post{border-bottom:1px solid #ddd;padding:14px 0}
.post small{display:block;color:#64748b;margin-top:5px}
#app{display:none}
.message{margin-top:12px;color:#b91c1c}
</style>
</head>
<body>
<header>
<h1>Celebridades em Destaque</h1>
<p>Administração do site</p>
</header>
<main>
<section class="card" id="login">
<h2>Acesso administrativo</h2>
<form id="loginForm">
<label for="username">Nome de usuário</label>
<input id="username" autocomplete="username" required>
<label for="password">Senha</label>
<input id="password" type="password" autocomplete="current-password" required>
<button type="submit">Entrar</button>
<div class="message" id="loginMessage"></div>
</form>
</section>

<div id="app">
<section class="card">
<h2 id="formTitle">Publicar notícia</h2>
<form id="postForm">
<input type="hidden" id="postId">
<label for="title">Título da notícia</label>
<input id="title" required>
<label for="category">Categoria</label>
<select id="category">
<option>Celebridades</option>
<option>Mídias Sociais</option>
<option>Política</option>
<option>Mundo</option>
<option>Entretenimento</option>
<option>Fé e Reflexão</option>
<option>Beleza</option>
<option>Outros</option>
</select>
<label for="image">Endereço da imagem (URL)</label>
<input id="image" type="url" placeholder="https://...">
<label for="excerpt">Resumo da notícia</label>
<textarea id="excerpt"></textarea>
<label for="content">Conteúdo completo</label>
<textarea id="content" required style="min-height:300px"></textarea>
<label for="status">Situação</label>
<select id="status">
<option value="published">Publicado</option>
<option value="draft">Rascunho</option>
</select>
<button type="submit">Salvar notícia</button>
<button type="button" class="secondary" onclick="resetForm()">Limpar formulário</button>
<div id="message" class="message"></div>
</form>
</section>

<section class="card">
<h2>Notícias cadastradas</h2>
<div id="posts">Carregando notícias...</div>
<button class="secondary" onclick="loadPosts()">Atualizar lista</button>
<button class="secondary" onclick="logout()">Sair do painel</button>
</section>
</div>
</main>

<script>
const $ = id => document.getElementById(id);

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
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
    await loadPosts();
    return true;
  } catch (error) {
    $('login').style.display = 'block';
    $('app').style.display = 'none';
    return false;
  }
}

$('loginForm').addEventListener('submit', async function(event) {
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

    if (!entered) {
      $('loginMessage').textContent = 'Não foi possível iniciar a sessão. Verifique o acesso.';
    }
  } catch (error) {
    $('loginMessage').textContent = error.message;
  }
});

function esc(value) {
  return String(value || '').replace(/[&<>"']/g, function(char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char];
  });
}

async function loadPosts() {
  try {
    const data = await api('/api/posts');

    $('posts').innerHTML = data.posts.length
      ? data.posts.map(function(post) {
          return '<div class="post">' +
            '<strong>' + esc(post.title) + '</strong>' +
            '<small>' + esc(post.category || 'Sem categoria') +
            ' — ' + (post.status === 'published' ? 'Publicado' : 'Rascunho') +
            '</small>' +
            '<button onclick="editPost(' + Number(post.id) + ')">Editar</button>' +
            '<button class="danger" onclick="deletePost(' + Number(post.id) + ')">Excluir</button>' +
            '</div>';
        }).join('')
      : 'Nenhuma notícia cadastrada.';
  } catch (error) {
    $('posts').textContent = error.message;
  }
}

function resetForm() {
  $('postForm').reset();
  $('postId').value = '';
  $('formTitle').textContent = 'Publicar notícia';
  $('message').textContent = '';
}

$('postForm').addEventListener('submit', async function(event) {
  event.preventDefault();

  const id = $('postId').value;

  const post = {
    title: $('title').value.trim(),
    category: $('category').value,
    image_url: $('image').value.trim(),
    excerpt: $('excerpt').value.trim(),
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
    await loadPosts();
  } catch (error) {
    $('message').textContent = error.message;
  }
});

async function editPost(id) {
  try {
    const data = await api('/api/posts');
    const post = data.posts.find(function(item) {
      return Number(item.id) === Number(id);
    });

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
    await loadPosts();
  } catch (error) {
    $('message').textContent = error.message;
  }
}

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
  } catch (error) {
    console.error(error);
  }

  location.replace('/admin?logout=' + Date.now());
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
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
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

function getCookie(request) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)ced_session=([^;]+)/);
  return match ? match[1] : null;
}

async function authenticated(request, env) {
  if (!env.ADMIN_PASSWORD || !env.ADMIN_USERNAME) return false;

  const token = getCookie(request);
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const expected = await sign(parts[0], env.ADMIN_PASSWORD);
  if (expected !== parts[1]) return false;

  try {
    const payload = JSON.parse(decodeBase64url(parts[0]));
    return payload.exp > Date.now() &&
      payload.username === env.ADMIN_USERNAME;
  } catch {
    return false;
  }
}

function cookieHeader(value, maxAge) {
  return "ced_session=" + value +
    "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + maxAge;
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
        const result = isAdmin
          ? await env.DB.prepare(
              "SELECT * FROM posts ORDER BY created_at DESC"
            ).all()
          : await env.DB.prepare(
              "SELECT * FROM posts WHERE status = 'published' ORDER BY created_at DESC"
            ).all();

        return json({ posts: result.results || [] });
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
