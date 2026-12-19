<div align="center">

# ⌨️ GitFetch — GitHub README'niz İçin Terminal Profil Kartları

**Akıllı Sobel ASCII art, özelleştirilebilir renk temaları ve sıfır bağımlılıklı canlı SVG API ile retro terminal tarzı profil kartları oluşturun.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://vercel.com/)

**🇬🇧 [Click here for English version](#english-version)**

<br />

<img src="img/2.png" alt="GitFetch Landing Page" width="900" />

<br />

</div>

---

## 🔍 GitFetch Nedir?

GitFetch, GitHub profil fotoğrafınızı **ASCII art'a** dönüştürür ve tamamen özelleştirilebilir bir **neofetch tarzı** terminal kartıyla birleştirir. Sonuç, `README.md` dosyanıza doğrudan gömebileceğiniz canlı bir SVG olarak sunulur.

Manuel görsel dışa aktarma yok. Build adımı yok. Sadece bir URL.

```
![GitFetch](https://your-domain.vercel.app/api/svg?user=KULLANICI_ADI&theme=matrix)
```

---

## ✨ Özellikler

| Özellik | Açıklama |
|---|---|
| **🖼 Sobel ASCII Motoru** | Kenar algılama, histogram normalizasyonu, Floyd–Steinberg dithering ve arka plan gürültü temizleme ile avatarınızı keskin ASCII art'a dönüştürür. |
| **🎨 8 Hazır Tema** | Dracula Dark, Cyberpunk Neon, Monokai Pro, Matrix Emerald, Nord Frost, Solarized Dark, Retro Amber, Tokyo Night — ve özel tema oluşturucu. |
| **📡 Canlı SVG API** | README'nize `<img src="/api/svg?user=xxx">` ekleyin. GitHub her sayfa yüklemesinde güncel kartı render eder. |
| **🔗 Tıklanabilir Link Dock** | Website, E-posta, LinkedIn, X/Twitter ve GitHub alanlarınızdan tema uyumlu `/api/badge` terminal butonları üretir — GitHub README'lerinde doğal olarak tıklanabilir. |
| **🧩 Sürükle & Bırak Editör** | İstatistik alanlarını yeniden sıralayın, bölüm başlıkları ve boş satırlar ekleyin; Studio değişiklikleriniz `localStorage` ile otomatik taslak olarak korunur. |
| **⚡ CSS Terminal Animasyonları** | Yanıp sönen imleç, daktilo yazma efekti ve kademeli belirme — saf CSS, JavaScript yok, GitHub'da doğal çalışır. |
| **📤 Dışa Aktarma Seçenekleri** | Markdown kod bloğunu kopyalayın, ham SVG indirin, Canlı API URL'sini kopyalayın veya ayarlarınızı JSON olarak dışa/içe aktarın. |
| **🛠 4 Adımlı Studio Sihirbazı** | Profil → ASCII Art → Veri Alanları → Tema & Stil — saniyeler içinde rehberli kurulum. |

---

## 🚀 Hızlı Başlangıç

### Gereksinimler

- **Node.js** ≥ 18
- **npm** veya **pnpm**

### Kurulum

```bash
# Repoyu klonlayın
git clone https://github.com/yigitardakidiman/gitfetch-readme-generator.git
cd gitfetch-readme-generator

# Bağımlılıkları yükleyin
npm install

# (Opsiyonel) GitHub API saatlik limitini 60'tan 5.000'e çıkarmak için .env.local oluşturun
cp .env.example .env.local

# Geliştirme sunucusunu başlatın
npm run dev

# Birim testlerini çalıştırın
npm test
```

[http://localhost:3000](http://localhost:3000) adresini açarak landing page'e ulaşın, ardından **$ launch‑studio** butonuna tıklayarak kartınızı oluşturmaya başlayın.

#### Opsiyonel Ortam Değişkeni (`GITHUB_TOKEN`)

Sunucu tarafındaki `/api/svg` endpoint'i token olmadan GitHub API'de IP başına saatte **60** istekle sınırlıdır. Kök dizindeki [`.env.example`](.env.example) dosyasını `.env.local` olarak kopyalayıp public okuma yetkili bir `GITHUB_TOKEN` tanımlarsanız limit saatte **5.000** isteğe çıkar:

```env
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

---

## 🎯 Kullanım

### 1. Studio Sihirbazı (Arayüz)

`/studio` adresine gidin ve 4 adımlı sihirbazı takip edin:

1. **Profil** — GitHub kullanıcı adınızı girerek avatarınızı ve istatistiklerinizi otomatik içe aktarın.
2. **ASCII Art** — Genişlik, kontrast, kenar keskinleştirme, dithering ve karakter setini ayarlayın.
3. **Veri Alanları** — Sürükle & bırak ile alanları düzenleyin, bölüm başlıkları ve boş satırlar ekleyin.
4. **Tema & Stil** — Renk paleti seçin, CSS animasyonlarını aktifleştirin ve önizleyin.

### 2. Canlı SVG API

Kartı herhangi bir Markdown dosyasına doğrudan gömün:

```markdown
![GitFetch Kartı](https://your-domain.vercel.app/api/svg?user=KULLANICI_ADI&theme=dracula&asciiWidth=55)
```

#### API Parametreleri

| Parametre | Varsayılan | Açıklama |
|---|---|---|
| `user` / `username` | — | GitHub kullanıcı adı |
| `theme` | `dracula` | Hazır tema anahtarı (`dracula`, `cyberpunk`, `monokai`, `matrix`, `nord`, `solarized`, `amber`, `tokyonight`) |
| `presetAscii` | — | Hazır ASCII sanatı (`octocat`, `tux`, `skull`, `neovim`, `coffee`) |
| `asciiWidth` / `width` | `55` | ASCII art sütun genişliği (`20..140`) |
| `fontSize` | otomatik | ASCII font boyutu (`4..20` px) |
| `contrast` | `1.2` | Kontrast çarpanı (`0.3..3.0`) |
| `brightness` | `0` | Parlaklık kaydırması (`-100..100`) |
| `edgeSharpen` | `0.4` | Sobel kenar vurgusu (`0..1`) |
| `charSetKey` / `charSet` | `detailed` | Karakter seti (`detailed`, `standard`, `blocks`, `edgeLine`, `retro`) |
| `invert` | `false` | Parlaklığı ters çevirir (`true` / `1`) |
| `dither` | `false` | Floyd–Steinberg dithering uygular (`true` / `1`) |
| `bgThreshold` | `0` | Açık arka plan gürültü bastırma eşiği (`0..100`) |
| `autoEnhance` | `true` | Otomatik histogram dengeleme (`false` / `0` ile kapatılır) |
| `animate` | `false` | `cursor` ve `typewriter` animasyonlarını birlikte açar |
| `cursor` | `false` | Yanıp sönen terminal imleci (`true` / `1`) |
| `typewriter` | `false` | Daktilo açılış animasyonu (`true` / `1`) |
| `fade` | `false` | Kademeli satır belirme animasyonu (`true` / `1`) |
| `config` | — | Tam özelleştirme için Base64URL kodlu JSON yapılandırması |

#### Tıklanabilir Terminal Link Dock (`/api/badge`)

GitHub, `<img>` olarak gömülen SVG dosyalarının içindeki bağlantıları güvenlik gereği etkisizleştirdiği için Studio, iletişim ve sosyal alanlarınızdan (Website, Email, LinkedIn, X/Twitter, GitHub, Instagram, YouTube) otomatik olarak tema uyumlu tıklanabilir terminal butonları oluşturur ve README gömme koduna ekler:

```html
<p align="left">
  <img src="https://your-domain.vercel.app/api/svg?user=KULLANICI_ADI&theme=dracula" alt="GitFetch Terminal" /><br />
  <a href="https://your-portfolio.dev"><img src="https://your-domain.vercel.app/api/badge?label=Website&theme=dracula" alt="Website" /></a>
</p>
```

---

## 🎨 Temalar

<table>
<tr>
<td align="center"><strong>Dracula Dark</strong><br/><code>#282a36</code></td>
<td align="center"><strong>Cyberpunk Neon</strong><br/><code>#0d0221</code></td>
<td align="center"><strong>Monokai Pro</strong><br/><code>#2d2a2e</code></td>
<td align="center"><strong>Matrix Emerald</strong><br/><code>#0a0f0d</code></td>
</tr>
<tr>
<td align="center">🟣🔵🟡</td>
<td align="center">🔴🟡🔵</td>
<td align="center">🔴🟡🟢</td>
<td align="center">🔴🟡🟢</td>
</tr>
<tr>
<td align="center"><strong>Nord Frost</strong><br/><code>#2e3440</code></td>
<td align="center"><strong>Solarized Dark</strong><br/><code>#002b36</code></td>
<td align="center"><strong>Retro Amber</strong><br/><code>#120c02</code></td>
<td align="center"><strong>Tokyo Night</strong><br/><code>#16161e</code></td>
</tr>
<tr>
<td align="center">🔴🟡🟢</td>
<td align="center">🔴🟡🟢</td>
<td align="center">🟠🟡🟢</td>
<td align="center">🔵🟣🟢</td>
</tr>
</table>

> ✨ Studio içindeki **Custom Color Palette** ile kendi renk temanızı da oluşturabilirsiniz.

---

## 🏗 Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| **Framework** | Next.js 14 (App Router) |
| **Stil** | Tailwind CSS 3.4 |
| **ASCII Motoru** | Özel Sobel kenar algılama + Floyd–Steinberg dithering |
| **SVG Dışa Aktarma** | CSS animasyon enjeksiyonlu el yapımı SVG renderer |
| **Smooth Scroll** | Lenis (`@studio-freight/lenis`) |
| **Arka Plan Efekti** | HTML5 2D Canvas (landing page glitch efekti) |
| **İkonlar** | Lucide React |
| **Testler** | Node.js yerleşik test runner (`node --test`) |

---

## 📁 Proje Yapısı

```
gitfetch-readme-generator/
├── app/
│   ├── api/badge/route.js      # Tıklanabilir terminal link rozetleri API endpoint
│   ├── api/svg/route.js        # Canlı SVG API endpoint
│   ├── studio/page.jsx         # 4 adımlı studio sihirbazı
│   ├── page.jsx                # Landing page
│   ├── layout.jsx              # Kök layout
│   └── globals.css             # Global stiller
├── components/
│   ├── AsciiControls.jsx       # ASCII ayar paneli
│   ├── BadgePicker.jsx         # Teknoloji rozet seçici
│   ├── CustomThemePicker.jsx   # Özel renk oluşturucu
│   ├── FieldEditor.jsx         # Sürükle & bırak alan editörü
│   ├── Header.jsx              # Studio başlık çubuğu
│   ├── LetterGlitch.jsx        # 2D Canvas glitch arka plan
│   ├── PreviewPanel.jsx        # Canlı terminal önizleme
│   └── SmoothScroll.jsx        # Lenis scroll wrapper
├── lib/
│   ├── ascii-engine.js         # Sobel, dithering, kenar algılama
│   ├── ascii-presets.js        # Hazır ASCII art tanımları
│   ├── github-api.js           # GitHub profil çekici
│   ├── link-dock.js            # Tıklanabilir terminal link dock yardımcıları
│   ├── neofetch-builder.js     # İstatistik → terminal çıktı oluşturucu
│   ├── presets.js              # Tema ve şablon ön tanımları
│   ├── studio-config.js        # Studio taslak / import sanitizasyonu
│   ├── svg-exporter.js         # Güvenli SVG string üretici
│   └── tech-badges.js          # Teknoloji rozet tanımları
├── tests/                      # Birim testleri (node --test)
├── img/                        # Ekran görüntüleri
├── .env.example                # Opsiyonel GITHUB_TOKEN şablonu
├── package.json
├── tailwind.config.js
└── next.config.mjs
```

---

## 🤝 Katkıda Bulunma

Katkılar, issue'lar ve özellik istekleri memnuniyetle karşılanır!

1. Repoyu forklayın
2. Branch oluşturun (`git checkout -b feat/harika-ozellik`)
3. Değişikliklerinizi commit edin (`git commit -m 'feat: harika özellik eklendi'`)
4. Branch'e push edin (`git push origin feat/harika-ozellik`)
5. Pull Request açın

### 💜 Katkıda Bulunanlar

GitFetch'e katkıda bulunan herkese teşekkürler!

<table>
  <tr>
    <td align="center"><a href="https://github.com/yigitardakidiman"><img src="https://github.com/yigitardakidiman.png?size=100" width="80" alt="yigitardakidiman" /><br /><sub><b>Yiğit Arda Kıdıman</b></sub></a></td>
    <td align="center"><a href="https://github.com/MetaMsa"><img src="https://github.com/MetaMsa.png?size=100" width="80" alt="MetaMsa" /><br /><sub><b>MetaMsa</b></sub></a></td>
    <td align="center"><a href="https://github.com/Mevinb"><img src="https://github.com/Mevinb.png?size=100" width="80" alt="Mevinb" /><br /><sub><b>Mevinb</b></sub></a></td>
    <td align="center"><a href="https://github.com/cyber-suraj"><img src="https://github.com/cyber-suraj.png?size=100" width="80" alt="cyber-suraj" /><br /><sub><b>cyber-suraj</b></sub></a></td>
  </tr>
</table>

---

## 📄 Lisans

Bu proje [MIT](LICENSE) lisansı ile lisanslanmıştır.

---

<div align="center">

**☕ ile yapıldı — [Yiğit Arda Kıdıman](https://github.com/yigitardakidiman)**

</div>

---

<a id="english-version"></a>
<details open>
<summary><strong>🇬🇧 English Version</strong></summary>

<br />

<div align="center">

## ⌨️ GitFetch — Terminal Profile Cards for GitHub READMEs

**Generate retro CLI system stats with smart Sobel ASCII art, custom color themes, and a zero‑dependency live SVG API endpoint.**

</div>

---

### 🔍 What is GitFetch?

GitFetch turns your GitHub profile picture into **ASCII art** and combines it with a fully customizable **neofetch‑style** terminal card — all rendered as a live SVG you can embed directly in your `README.md`.

No manual image exports. No build steps. Just a URL.

```
![GitFetch](https://your-domain.vercel.app/api/svg?user=USERNAME&theme=matrix)
```

---

### ✨ Features

| Feature | Description |
|---|---|
| **🖼 Sobel ASCII Engine** | Edge‑detection, histogram normalization, Floyd–Steinberg dithering, and background noise cleaning turn any avatar into sharp ASCII art. |
| **🎨 8 Built‑in Themes** | Dracula Dark, Cyberpunk Neon, Monokai Pro, Matrix Emerald, Nord Frost, Solarized Dark, Retro Amber, Tokyo Night — plus a custom theme builder. |
| **📡 Live SVG API** | Embed `<img src="/api/svg?user=xxx">` in your README. GitHub renders it on every page load — always up to date. |
| **🔗 Clickable Link Dock** | Generates theme‑matched `/api/badge` terminal buttons from your Website, Email, LinkedIn, X/Twitter, and GitHub fields — natively clickable inside GitHub READMEs. |
| **🧩 Drag & Drop Editor** | Reorder stats fields, add section headers and blank‑line spacers with drag‑and‑drop, with automatic `localStorage` draft saving in Studio. |
| **⚡ CSS Terminal Animations** | Blinking cursor, typewriter typing effect, and staggered fade‑in — pure CSS, no JavaScript, works natively on GitHub. |
| **📤 Export Options** | Copy the Markdown code block, download the raw SVG, copy the Live API URL, or export/import your config as JSON. |
| **🛠 4‑Step Studio Wizard** | Profile → ASCII Art → Data Fields → Theme & Style — guided setup in seconds. |

---

### 🚀 Quick Start

#### Prerequisites

- **Node.js** ≥ 18
- **npm** or **pnpm**

#### Installation

```bash
# Clone the repo
git clone https://github.com/yigitardakidiman/gitfetch-readme-generator.git
cd gitfetch-readme-generator

# Install dependencies
npm install

# (Optional) Create .env.local to raise the GitHub API rate limit from 60 to 5,000 req/hr
cp .env.example .env.local

# Start dev server
npm run dev

# Run unit tests
npm test
```

Open [http://localhost:3000](http://localhost:3000) to launch the landing page, then click **$ launch‑studio** to start building your card.

#### Optional Environment Variable (`GITHUB_TOKEN`)

Without a token, server‑side calls from `/api/svg` are rate‑limited by GitHub to **60** requests/hour per IP. Copy [`.env.example`](.env.example) to `.env.local` and set a read‑only `GITHUB_TOKEN` to increase the limit to **5,000** requests/hour:

```env
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

---

### 🎯 Usage

#### 1. Studio Wizard (GUI)

Navigate to `/studio` and follow the 4‑step wizard:

1. **Profile** — Enter your GitHub username to auto‑import your avatar and stats.
2. **ASCII Art** — Tune width, contrast, edge sharpening, dithering, and character set.
3. **Data Fields** — Edit, reorder, add sections and blank lines via drag & drop.
4. **Theme & Style** — Pick a color palette, enable CSS animations, and preview.

#### 2. Live SVG API

Embed the card directly in any Markdown file:

```markdown
![GitFetch Card](https://your-domain.vercel.app/api/svg?user=USERNAME&theme=dracula&asciiWidth=55)
```

##### API Parameters

| Param | Default | Description |
|---|---|---|
| `user` / `username` | — | GitHub username |
| `theme` | `dracula` | Built‑in theme key (`dracula`, `cyberpunk`, `monokai`, `matrix`, `nord`, `solarized`, `amber`, `tokyonight`) |
| `presetAscii` | — | Built‑in ASCII preset (`octocat`, `tux`, `skull`, `neovim`, `coffee`) |
| `asciiWidth` / `width` | `55` | ASCII art column width (`20..140`) |
| `fontSize` | auto | ASCII font size (`4..20` px) |
| `contrast` | `1.2` | Contrast multiplier (`0.3..3.0`) |
| `brightness` | `0` | Brightness offset (`-100..100`) |
| `edgeSharpen` | `0.4` | Sobel edge emphasis (`0..1`) |
| `charSetKey` / `charSet` | `detailed` | Character set (`detailed`, `standard`, `blocks`, `edgeLine`, `retro`) |
| `invert` | `false` | Invert luminance (`true` / `1`) |
| `dither` | `false` | Apply Floyd–Steinberg dithering (`true` / `1`) |
| `bgThreshold` | `0` | Light background noise suppression threshold (`0..100`) |
| `autoEnhance` | `true` | Auto histogram stretch (set `false` / `0` to disable) |
| `animate` | `false` | Enables both `cursor` and `typewriter` animations |
| `cursor` | `false` | Blinking terminal prompt cursor (`true` / `1`) |
| `typewriter` | `false` | Typewriter boot sequence (`true` / `1`) |
| `fade` | `false` | Staggered line fade‑in (`true` / `1`) |
| `config` | — | Base64URL‑encoded JSON config for full customization |

##### Clickable Terminal Link Dock (`/api/badge`)

Because GitHub strips links embedded inside `<img src="...svg">`, Studio automatically builds a theme‑matched row of natively clickable `/api/badge` terminal buttons from your Website, Email, LinkedIn, X/Twitter, GitHub, Instagram, and YouTube fields and bundles them into your README embed snippet:

```html
<p align="left">
  <img src="https://your-domain.vercel.app/api/svg?user=USERNAME&theme=dracula" alt="GitFetch Terminal" /><br />
  <a href="https://your-portfolio.dev"><img src="https://your-domain.vercel.app/api/badge?label=Website&theme=dracula" alt="Website" /></a>
</p>
```

---

### 🏗 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 14 (App Router) |
| **Styling** | Tailwind CSS 3.4 |
| **ASCII Engine** | Custom Sobel edge‑detection + Floyd–Steinberg dithering |
| **SVG Export** | Hand‑built SVG renderer with CSS animation injection |
| **Smooth Scroll** | Lenis (`@studio-freight/lenis`) |
| **Background Effect** | HTML5 2D Canvas (landing page glitch effect) |
| **Icons** | Lucide React |
| **Tests** | Node.js built‑in test runner (`node --test`) |

---

### 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the repo
2. Create your branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a Pull Request

#### 💜 Contributors

Thanks to everyone who has contributed to GitFetch!

<table>
  <tr>
    <td align="center"><a href="https://github.com/yigitardakidiman"><img src="https://github.com/yigitardakidiman.png?size=100" width="80" alt="yigitardakidiman" /><br /><sub><b>Yiğit Arda Kıdıman</b></sub></a></td>
    <td align="center"><a href="https://github.com/MetaMsa"><img src="https://github.com/MetaMsa.png?size=100" width="80" alt="MetaMsa" /><br /><sub><b>MetaMsa</b></sub></a></td>
    <td align="center"><a href="https://github.com/Mevinb"><img src="https://github.com/Mevinb.png?size=100" width="80" alt="Mevinb" /><br /><sub><b>Mevinb</b></sub></a></td>
    <td align="center"><a href="https://github.com/cyber-suraj"><img src="https://github.com/cyber-suraj.png?size=100" width="80" alt="cyber-suraj" /><br /><sub><b>cyber-suraj</b></sub></a></td>
  </tr>
</table>

---

### 📄 License

This project is [MIT](LICENSE) licensed.

---

<div align="center">

**Built with ☕ by [Yiğit Arda Kıdıman](https://github.com/yigitardakidiman)**

</div>

</details>
