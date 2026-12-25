<div align="center">

# ⌨️ GitFetch

**GitHub README'niz için terminal tarzı profil kartları: avatarınız ASCII art olarak, yanında neofetch tarzı bir istatistik paneli, canlı SVG olarak sunulur.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://gitfetch.kidiman.com/)

[English](README.md) · **Türkçe**

[**Studio'yu aç →**](https://gitfetch.kidiman.com/studio)

</div>

<table>
  <tr>
    <td width="50%"><img src="img/3.png" alt="GitFetch Studio" /></td>
    <td width="50%"><img src="img/1.png" alt="GitHub profilinde bir GitFetch kartı" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Kartınızı Studio'da tasarlayın…</sub></td>
    <td align="center"><sub>…ve profil README'nize gömün</sub></td>
  </tr>
</table>

## 🚀 30 saniyede başlayın

Aşağıdaki satırı profil `README.md` dosyanıza yapıştırın ve `KULLANICI_ADI` kısmını değiştirin:

```markdown
[![GitFetch](https://gitfetch.kidiman.com/api/svg?user=KULLANICI_ADI&theme=matrix)](https://github.com/yigitardakidiman/gitfetch-readme-generator)
```

Kart, başkaları da GitFetch'i bulabilsin diye bu repoya bağlantı verir. Bağlantı isteğe bağlıdır: Studio'da **Link to GitFetch** butonuyla kapatabilirsiniz.

Görsel dışa aktarma yok, build adımı yok: kart her istekte yeniden oluşturulur. ASCII art, alanlar ve renkler üzerinde tam kontrol için [Studio'yu](https://gitfetch.kidiman.com/studio) kullanın ve ürettiği gömme kodunu kopyalayın.

## ✨ Özellikler

- **Sobel ASCII motoru:** kenar algılama, histogram normalizasyonu, Floyd–Steinberg dithering ve arka plan temizliği ile her avatarı keskin ASCII art'a dönüştürür.
- **8 hazır tema** ve özel renk paleti oluşturucu.
- **Canlı SVG API:** repo, yıldız, takipçi sayıları ve hesap yaşı, kartı yapıştırdıktan sonra da güncellenir. Studio'da hazırlanan kartlar da buna dahil.
- **Tıklanabilir link dock:** web siteniz, e-postanız ve sosyal hesaplarınız için tema uyumlu `/api/badge` butonları; GitHub'da tıklanabilir kalır.
- **Sürükle & bırak alan editörü:** bölüm başlıkları, boş satırlar ve otomatik taslak kaydı.
- **CSS terminal animasyonları:** yanıp sönen imleç, daktilo ve kademeli belirme; saf CSS olduğu için GitHub'da çalışır.
- **Dışa aktarma seçenekleri:** Markdown kod bloğu, ham SVG indirme, canlı API URL'si, JSON yapılandırma dışa/içe aktarma.

## 🎯 Kullanım

### Studio

[`/studio`](https://gitfetch.kidiman.com/studio) adresini açın ve 4 adımı izleyin:

1. **Profil:** GitHub kullanıcı adınızı girerek avatarınızı ve istatistiklerinizi içe aktarın.
2. **ASCII Art:** genişlik, kontrast, kenar keskinleştirme, dithering ve karakter setini ayarlayın.
3. **Veri Alanları:** alanları düzenleyin ve sıralayın, bölüm başlıkları ve boş satırlar ekleyin.
4. **Tema & Stil:** bir palet seçin, animasyonları açın ve önizleyin.

### SVG API

```markdown
![GitFetch](https://gitfetch.kidiman.com/api/svg?user=KULLANICI_ADI&theme=dracula&asciiWidth=55)
```

<details>
<summary><strong>Tüm API parametreleri</strong></summary>

<br />

| Parametre | Varsayılan | Açıklama |
|---|---|---|
| `user` / `username` | — | GitHub kullanıcı adı |
| `theme` | `dracula` | `dracula`, `cyberpunk`, `monokai`, `matrix`, `nord`, `solarized`, `amber`, `tokyonight` |
| `presetAscii` | — | Hazır ASCII art: `octocat`, `tux`, `skull`, `neovim`, `coffee` |
| `asciiWidth` / `width` | `55` | ASCII art sütun genişliği (`20..140`) |
| `fontSize` | otomatik | ASCII font boyutu (`4..20` px) |
| `contrast` | `1.2` | Kontrast çarpanı (`0.3..3.0`) |
| `brightness` | `0` | Parlaklık kaydırması (`-100..100`) |
| `edgeSharpen` | `0.4` | Sobel kenar vurgusu (`0..1`) |
| `charSetKey` / `charSet` | `detailed` | `detailed`, `standard`, `blocks`, `edgeLine`, `retro` |
| `invert` | `false` | Parlaklığı ters çevirir (`true` / `1`) |
| `dither` | `false` | Floyd–Steinberg dithering (`true` / `1`) |
| `bgThreshold` | `0` | Açık arka plan gürültü bastırma (`0..100`) |
| `autoEnhance` | `true` | Otomatik histogram dengeleme (`false` / `0` ile kapatılır) |
| `animate` | `false` | `cursor` ve `typewriter` animasyonlarını birlikte açar |
| `cursor` | `false` | Yanıp sönen terminal imleci (`true` / `1`) |
| `typewriter` | `false` | Daktilo açılış animasyonu (`true` / `1`) |
| `fade` | `false` | Kademeli satır belirme (`true` / `1`) |
| `config` | — | Studio'nun ürettiği Base64URL kodlu JSON yapılandırması |

</details>

<details>
<summary><strong>Hangi değerler canlı kalır</strong></summary>

<br />

Studio'da hazırlanan kartlarda şu satırlar, Studio'nun ürettiği biçimde kaldıkları sürece GitHub'dan yenilenir:

| Satır | Biçim |
|---|---|
| `Repos` | `18 \| Stars: 16` |
| `Followers` | `28 \| Following: 27` |
| `Uptime` | `2 years, 0 months, 9 days` (yalnızca GitHub hesabının yaşıyla uyuşuyorsa) |

- Diğer satırlar yazdığınız gibi kalır. Bir sayının sabit kalmasını istiyorsanız farklı biçimde yazın, örneğin `18 repo`.
- Kart başlığı `KULLANICI_ADI@github` olmalıdır. `ben@laptop` gibi özel bir başlıkta tüm satırlar kaydettiğiniz değerlerde kalır.
- GitHub'a ulaşılamazsa ya da istek sınırı dolarsa kart, `config` içindeki değerleri gösterir.
- Sayılar ve kartlar 15'er dakika önbellekte tutulur. GitHub da README görsellerini önbelleğe aldığı için bir değişikliğin görünmesi yaklaşık bir saati bulabilir.

</details>

<details>
<summary><strong>Tıklanabilir link dock (<code>/api/badge</code>)</strong></summary>

<br />

GitHub, `<img>` ile gömülen SVG'lerin içindeki bağlantıları devre dışı bırakır. Bu yüzden Studio; Website, E-posta, LinkedIn, X/Twitter, GitHub, Instagram ve YouTube alanlarınızı tema uyumlu rozet butonlarına dönüştürür ve gömme kodunuza ekler:

```html
<p align="left">
  <img src="https://gitfetch.kidiman.com/api/svg?user=KULLANICI_ADI&theme=dracula" alt="GitFetch Terminal" /><br />
  <a href="https://your-portfolio.dev"><img src="https://gitfetch.kidiman.com/api/badge?label=Website&theme=dracula" alt="Website" /></a>
</p>
```

</details>

<details>
<summary><strong>Tıklanabilir terminal bloğu</strong></summary>

<br />

Bağlantılar düz `<pre>` metninin içinde de çalışır; yani görsel kullanmadan terminal tarzı bir bölüm ekleyebilirsiniz. Studio'da **Interactive CLI** sekmesini açın, metni düzenleyin ve HTML'i kopyalayın:

```text
$ ls projects/
[Projem](https://github.com/KULLANICI_ADI/project) :: ne işe yarar ([demo](https://example.com))
```

</details>

## 🎨 Temalar

| Tema | Anahtar | Arka plan |
|---|---|---|
| Dracula Dark | `dracula` | `#282a36` |
| Cyberpunk Neon | `cyberpunk` | `#0d0221` |
| Monokai Pro | `monokai` | `#2d2a2e` |
| Matrix Emerald | `matrix` | `#0a0f0d` |
| Nord Frost | `nord` | `#2e3440` |
| Solarized Dark | `solarized` | `#002b36` |
| Retro Amber | `amber` | `#120c02` |
| Tokyo Night | `tokyonight` | `#16161e` |

Studio'daki **Custom Color Palette** ile kendi paletinizi de oluşturabilirsiniz.

## 🛠 Kendi sunucunuzda çalıştırın

**Node.js ≥ 20.9** gerekir.

```bash
git clone https://github.com/yigitardakidiman/gitfetch-readme-generator.git
cd gitfetch-readme-generator
npm install
cp .env.example .env.local   # opsiyonel, aşağıya bakın
npm run dev                  # http://localhost:3000
npm test                     # birim testleri
npm run lint                 # ESLint
```

GitHub API yanıtları 15 dakika önbellekte tutulur. Token olmadan sunucu, IP başına saatte **60** GitHub API isteği yapabilir. Önbellekte olmayan bir kart en az iki, Studio'da profil içe aktarma yaklaşık üç istek harcar. `.env.local` dosyasında okuma yetkili bir `GITHUB_TOKEN` tanımlarsanız bu sınır **5.000**'e çıkar:

```env
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

<details>
<summary><strong>Teknoloji yığını</strong></summary>

<br />

| Katman | Teknoloji |
|---|---|
| Framework | Next.js 16 (App Router) |
| Stil | Tailwind CSS 3.4 |
| ASCII motoru | Özel Sobel kenar algılama + Floyd–Steinberg dithering |
| SVG dışa aktarma | CSS animasyonlu, elle yazılmış SVG renderer |
| Smooth scroll | Lenis (`lenis`) |
| Arka plan efekti | HTML5 2D Canvas (landing page glitch efekti) |
| İkonlar | Lucide React |
| Testler | Node.js yerleşik test runner (`node --test`) |

</details>

<details>
<summary><strong>Proje yapısı</strong></summary>

<br />

```
gitfetch-readme-generator/
├── app/
│   ├── api/badge/route.js      # Tıklanabilir link dock rozetleri
│   ├── api/github-user/route.js # Studio içe aktarması için profil verisi
│   ├── api/svg/route.js        # Canlı SVG API
│   ├── studio/page.jsx         # 4 adımlı Studio
│   ├── page.jsx                # Landing page, yıldız sayısını yükler
│   ├── layout.jsx              # Kök layout
│   └── globals.css             # Global stiller
├── components/
│   ├── AsciiControls.jsx       # ASCII ayar paneli
│   ├── BadgePicker.jsx         # Teknoloji rozeti seçici
│   ├── CustomThemePicker.jsx   # Özel renk oluşturucu
│   ├── FieldEditor.jsx         # Sürükle & bırak alan editörü
│   ├── Header.jsx              # Studio başlık çubuğu
│   ├── LandingPage.jsx         # Landing page (arayüz)
│   ├── LetterGlitch.jsx        # 2D canvas glitch arka plan
│   ├── PreviewPanel.jsx        # Canlı önizleme ve gömme kodu
│   └── SmoothScroll.jsx        # Lenis scroll wrapper
├── lib/
│   ├── ascii-engine.js         # Sobel, dithering, kenar algılama
│   ├── ascii-presets.js        # Hazır ASCII art
│   ├── avatar-image.js         # Avatar indirme ve çözme sınırları
│   ├── config-codec.js         # Gömme config kodlaması (sıkıştırılmış + eski biçim)
│   ├── config-decode.js        # Sunucu tarafı config çözme
│   ├── github-api.js           # GitHub profil çekici
│   ├── header-title.js         # Kart başlığı → GitHub kullanıcı adı
│   ├── limits.js               # Ortak kart limitleri (Studio + API)
│   ├── live-stats.js           # Studio kartlarında GitHub sayılarını yeniler
│   ├── link-dock.js            # Link dock yardımcıları
│   ├── neofetch-builder.js     # İstatistik → terminal çıktısı
│   ├── presets.js              # Temalar ve şablonlar
│   ├── repo.js                 # Repo adresi
│   ├── studio-config.js        # Taslak / içe aktarma temizliği
│   ├── studio-import.js        # Studio için GitHub profili içe aktarma
│   ├── svg-exporter.js         # Güvenli SVG string üretici
│   ├── tech-badges.js          # Teknoloji rozeti tanımları
│   └── use-clipboard-copy.js   # Geri bildirimli pano kopyalama hook'u
├── tests/                      # Birim testleri (node --test)
├── img/                        # Ekran görüntüleri
└── .env.example                # Opsiyonel GITHUB_TOKEN şablonu
```

</details>

## 🤝 Katkıda bulunma

Katkılar, issue'lar ve özellik istekleri memnuniyetle karşılanır! Yerel kurulum, kontroller ve PR kuralları için [katkı rehberine](./CONTRIBUTING.md) göz atın (rehber İngilizce, ama issue ve PR'ları Türkçe açabilirsiniz). Başlamak için [`good first issue`](https://github.com/yigitardakidiman/gitfetch-readme-generator/labels/good%20first%20issue) etiketli issue'lar iyi bir yer.

### 💜 Katkıda bulunanlar

GitFetch'e katkıda bulunan herkese teşekkürler!

<table>
  <tr>
    <td align="center"><a href="https://github.com/yigitardakidiman"><img src="https://github.com/yigitardakidiman.png?size=100" width="80" alt="yigitardakidiman" /><br /><sub><b>Yiğit Arda Kıdıman</b></sub></a></td>
    <td align="center"><a href="https://github.com/MetaMsa"><img src="https://github.com/MetaMsa.png?size=100" width="80" alt="MetaMsa" /><br /><sub><b>MetaMsa</b></sub></a></td>
    <td align="center"><a href="https://github.com/Mevinb"><img src="https://github.com/Mevinb.png?size=100" width="80" alt="Mevinb" /><br /><sub><b>Mevinb</b></sub></a></td>
    <td align="center"><a href="https://github.com/cyber-suraj"><img src="https://github.com/cyber-suraj.png?size=100" width="80" alt="cyber-suraj" /><br /><sub><b>cyber-suraj</b></sub></a></td>
    <td align="center"><a href="https://github.com/besteaydogan"><img src="https://github.com/besteaydogan.png?size=100" width="80" alt="besteaydogan" /><br /><sub><b>Beste Aydoğan</b></sub></a></td>
  </tr>
</table>

## 📄 Lisans

[MIT](LICENSE)

<div align="center">

<sub><a href="https://github.com/yigitardakidiman">Yiğit Arda Kıdıman</a> tarafından ☕ ile yapıldı</sub>

</div>
