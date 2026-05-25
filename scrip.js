const apiBase = "https://restcountries.com/v3.1";
const defaultUrl = `${apiBase}/all?fields=name,capital,currencies,flags,population,cca3`;
const searchInput = document.querySelector("#searchInput");
const refreshButton = document.querySelector("#refreshButton");
const languageInput = document.querySelector("#languageInput");
const languageButton = document.querySelector("#languageButton");
const serviceInput = document.querySelector("#serviceInput");
const fieldsInput = document.querySelector("#fieldsInput");
const customButton = document.querySelector("#customButton");
const countriesGrid = document.querySelector("#countriesGrid");
const statusMessage = document.querySelector("#statusMessage");
const countryModal = document.querySelector("#countryModal");
const modalBody = document.querySelector("#modalBody");
const modalClose = document.querySelector("#modalClose");
let countries = [];

async function fetchCountries(url = defaultUrl, sourceLabel = "países") {
  statusMessage.textContent = `Carregando ${sourceLabel}...`;
  countriesGrid.innerHTML = "";
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const list = Array.isArray(data) ? data : [data];
    countries = list
      .map(normalizeCountry)
      .sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }),
      );
    renderCountries(countries);
    statusMessage.textContent = `Exibindo ${countries.length} ${sourceLabel}. Use a busca para filtrar por nome.`;
  } catch (error) {
    statusMessage.textContent =
      "Erro ao carregar dados. Verifique sua conexão e tente novamente.";
    countriesGrid.innerHTML = `<div class=\"empty-state\">Não foi possível carregar os países. ${error.message}</div>`;
    console.error(error);
  }
}

function normalizeCountry(country) {
  return {
    raw: country,
    name: country.name?.common || country.name || "Sem nome",
    capital:
      Array.isArray(country.capital) && country.capital.length
        ? country.capital[0]
        : "Sem capital",
    currencies: country.currencies || {},
    flags: country.flags || {},
    population:
      typeof country.population === "number" ? country.population : null,
    cca3: country.cca3 || null,
  };
}

function formatCurrencies(currencies) {
  const entries = Object.entries(currencies);
  if (!entries.length) return "Sem informações sobre moedas";
  return entries
    .map(
      ([code, info]) =>
        `${code} — ${info.name}${info.symbol ? ` (${info.symbol})` : ""}`,
    )
    .join("; ");
}

function formatValue(value) {
  if (value === null || value === undefined) return "-";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object")
    return Object.entries(value)
      .map(([key, val]) => `${key}: ${formatValue(val)}`)
      .join("; ");
  return String(value);
}

function renderExtraFields(raw) {
  const ignoreKeys = [
    "name",
    "capital",
    "currencies",
    "flags",
    "population",
    "translations",
    "cca3",
  ];
  return Object.entries(raw)
    .filter(([key]) => !ignoreKeys.includes(key))
    .map(
      ([key, value]) =>
        `<p><strong>${key.replace(/_/g, " ")}:</strong> ${formatValue(value)}</p>`,
    )
    .join("");
}

function renderCountries(list) {
  if (!list.length) {
    countriesGrid.innerHTML = `<div class=\"empty-state\">Nenhum país encontrado. Tente outro termo de busca.</div>`;
    return;
  }
  countriesGrid.innerHTML = list
    .map((country) => {
      const flagUrl = country.flags?.svg || country.flags?.png;
      return `
      <article class="card" data-cca3="${country.cca3 || ""}">
        ${flagUrl ? `<div class="flag"><img src="${flagUrl}" alt="Bandeira de ${country.name}" loading="lazy" /></div>` : ""}
        <h2>${country.name}</h2>
        <p><strong>Capital:</strong> ${country.capital}</p>
        <p><strong>Habitantes:</strong> ${country.population !== null ? country.population.toLocaleString("pt-BR") : "Não disponível"}</p>
        <p><strong>Moedas:</strong> ${formatCurrencies(country.currencies)}</p>
        <p class="click-note">Clique no país para ver mais informações</p>
        ${renderExtraFields(country.raw)}
      </article>`;
    })
    .join("");
}

function formatList(value) {
  if (!value) return "–";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return Object.values(value).join(", ");
  return String(value);
}

async function fetchCapitalImage(capital) {
  if (!capital) return null;
  try {
    const response = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(capital)}`,
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data.originalimage?.source || data.thumbnail?.source || null;
  } catch (error) {
    return null;
  }
}

function buildDetailsHtml(country, capitalImageUrl) {
  const flagUrl = country.flags?.svg || country.flags?.png;
  return `
    ${flagUrl ? `<div class="flag"><img src="${flagUrl}" alt="Bandeira de ${country.name}" loading="lazy" /></div>` : ""}
    <h2>${country.name}</h2>
    ${capitalImageUrl ? `<div class="capital-image"><img src="${capitalImageUrl}" alt="Imagem de ${country.capital}" loading="lazy" /></div>` : ""}
    ${capitalImageUrl ? `<p class="image-credit">Imagem livre: Wikimedia Commons</p>` : ""}
    <div class="details-grid">
      <div><strong>Capital:</strong><p>${country.capital}</p></div>
      <div><strong>Habitantes:</strong><p>${country.population !== null ? country.population.toLocaleString("pt-BR") : "Não disponível"}</p></div>
      <div><strong>Região:</strong><p>${country.raw.region || "–"}</p></div>
      <div><strong>Sub-região:</strong><p>${country.raw.subregion || "–"}</p></div>
      <div><strong>Continentes:</strong><p>${formatList(country.raw.continents)}</p></div>
      <div><strong>Área:</strong><p>${country.raw.area ? `${country.raw.area.toLocaleString("pt-BR")} km²` : "–"}</p></div>
      <div><strong>Idiomas:</strong><p>${formatList(country.raw.languages)}</p></div>
      <div><strong>Fronteiras:</strong><p>${formatList(country.raw.borders)}</p></div>
      <div><strong>Fusos-horários:</strong><p>${formatList(country.raw.timezones)}</p></div>
      <div><strong>Cód. telefônico:</strong><p>${formatValue(country.raw.idd)}</p></div>
      <div><strong>CCA2 / CCA3:</strong><p>${country.raw.cca2 || "–"} / ${country.raw.cca3 || "–"}</p></div>
    </div>
    <p><strong>Moedas:</strong> ${formatCurrencies(country.currencies)}</p>
    ${renderExtraFields(country.raw)}
  `;
}

function openModal() {
  countryModal.classList.remove("hidden");
  countryModal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  countryModal.classList.add("hidden");
  countryModal.setAttribute("aria-hidden", "true");
  modalBody.innerHTML = "";
}

async function showCountryDetails(cca3) {
  if (!cca3) return;
  try {
    const response = await fetch(
      `${apiBase}/alpha/${encodeURIComponent(cca3)}?fields=name,capital,currencies,flags,population,region,subregion,continents,area,languages,borders,timezones,idd,cca2,cca3`,
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const item = Array.isArray(data) ? data[0] : data;
    const country = normalizeCountry(item);
    country.raw = item;
    const capitalImageUrl = await fetchCapitalImage(country.capital);
    modalBody.innerHTML = buildDetailsHtml(country, capitalImageUrl);
    openModal();
  } catch (error) {
    statusMessage.textContent = "Erro ao carregar detalhes do país.";
    console.error(error);
  }
}

countriesGrid.addEventListener("click", (event) => {
  const card = event.target.closest(".card");
  if (!card) return;
  const cca3 = card.dataset.cca3;
  if (!cca3) return;
  showCountryDetails(cca3);
});

modalClose.addEventListener("click", closeModal);
countryModal.addEventListener("click", (event) => {
  if (event.target === countryModal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !countryModal.classList.contains("hidden"))
    closeModal();
});

function filterCountries() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = query
    ? countries.filter((country) => country.name.toLowerCase().includes(query))
    : countries;
  renderCountries(filtered);
  statusMessage.textContent = filtered.length
    ? `Exibindo ${filtered.length} países para "${query}".`
    : `Exibindo ${countries.length} países.`;
}

function buildServicePath(service) {
  return service
    .split("/")
    .map((part) => encodeURIComponent(part.trim()))
    .filter(Boolean)
    .join("/");
}

languageButton.addEventListener("click", () => {
  const code = languageInput.value.trim().toLowerCase();
  if (!code) {
    statusMessage.textContent = "Informe um código de idioma para buscar.";
    return;
  }
  fetchCountries(
    `${apiBase}/lang/${encodeURIComponent(code)}?fields=name,capital,currencies,flags,population,cca3`,
    `países com idioma ${code}`,
  );
});

customButton.addEventListener("click", () => {
  const service = serviceInput.value.trim();
  const fields = fieldsInput.value.trim();
  if (!service || !fields) {
    statusMessage.textContent =
      "Preencha o serviço e os campos para executar a consulta.";
    return;
  }
  const path = buildServicePath(service);
  let safeFields = fields
    .split(",")
    .map((field) => field.trim())
    .filter(Boolean)
    .join(",");
  if (safeFields.includes("name") && !safeFields.includes("cca3")) {
    safeFields += ",cca3";
  }
  if (!path || !safeFields) {
    statusMessage.textContent = "Serviço ou campos inválidos.";
    return;
  }
  fetchCountries(
    `${apiBase}/${path}?fields=${encodeURIComponent(safeFields)}`,
    `consulta customizada ${service}`,
  );
});

searchInput.addEventListener("input", filterCountries);
refreshButton.addEventListener("click", () => fetchCountries());
window.addEventListener("load", () => fetchCountries());
