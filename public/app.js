const byId = (id) => document.getElementById(id);
const login = byId('login');
const create = byId('create');
const dialog = byId('create-dialog');
const status = byId('status');
const createStatus = byId('create-status');
const openCreate = byId('open-create');
const logout = byId('logout');
const empty = byId('empty');
const projects = byId('projects');

let config;
let token;

// The session lives in memory and is cleared when the page closes.
async function request(path, options = {}) {
  const response = await fetch(config.url + path, {
    ...options,
    headers: {
      apikey: config.key,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.status === 204 ? null : response.json();
}

async function loadProjects() {
  const rows = await request('/rest/v1/projects?select=id,title,created_at&order=created_at.desc');
  projects.replaceChildren(...rows.map(({ title }) => {
    const item = document.createElement('li');
    item.textContent = title;
    return item;
  }));
  empty.textContent = 'Aún no tienes proyectos guardados.';
  empty.hidden = rows.length > 0;
  return rows;
}

login.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    const form = new FormData(login);
    const session = await request('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    });
    token = session.access_token;
    login.reset();
    login.hidden = true;
    logout.hidden = false;
    logout.disabled = true;
    status.textContent = 'Sesión iniciada. Cargando proyectos…';
    await loadProjects();
    status.textContent = 'Proyectos consultados en Supabase.';
    openCreate.disabled = false;
  } catch {
    status.textContent = token
      ? 'Sesión iniciada, pero no se pudieron consultar los proyectos.'
      : 'No se pudo iniciar sesión. Comprueba tus datos e inténtalo de nuevo.';
  } finally {
    button.disabled = false;
    logout.disabled = false;
  }
});

logout.addEventListener('click', () => {
  token = undefined;
  openCreate.disabled = true;
  logout.hidden = true;
  login.hidden = false;
  projects.replaceChildren();
  empty.hidden = false;
  empty.textContent = 'Tus proyectos aparecerán aquí después de iniciar sesión.';
  status.textContent = 'Sesión cerrada en esta página.';
});

openCreate.addEventListener('click', () => {
  create.reset();
  createStatus.textContent = '';
  dialog.showModal();
});
byId('cancel').addEventListener('click', () => dialog.close());

create.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = new FormData(create).get('title').trim();
  if (!title) {
    createStatus.textContent = 'Escribe un título para el proyecto.';
    return;
  }
  const button = event.submitter;
  button.disabled = true;
  logout.disabled = true;
  try {
    const [saved] = await request('/rest/v1/projects?select=id,title', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ title }),
    });
    dialog.close();
    status.textContent = 'Proyecto guardado. Comprobando lectura…';
    try {
      const rows = await loadProjects();
      status.textContent = rows.some((row) => row.id === saved.id)
        ? 'Proyecto guardado y recuperado desde Supabase.'
        : 'Proyecto guardado. La consulta no devolvió su identificador.';
    } catch {
      status.textContent = 'Proyecto guardado. Falló la consulta de verificación.';
    }
  } catch {
    createStatus.textContent = 'No se pudo confirmar el guardado. Consulta tus proyectos antes de volver a intentarlo.';
  } finally {
    button.disabled = false;
    logout.disabled = false;
  }
});

try {
  const response = await fetch('/config.json');
  config = await response.json();
  if (config) {
    login.hidden = false;
    status.textContent = 'Inicia sesión para consultar tus proyectos.';
  } else {
    status.textContent = 'La conexión con Supabase está pendiente.';
  }
} catch {
  status.textContent = 'No se pudo cargar la configuración de SaberLab.';
}
