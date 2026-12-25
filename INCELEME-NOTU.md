# İnceleme notu: terminal bloğu ve linkli kart

> **Durum: bakılacak.** Bu dal henüz `main`'e birleştirilmek için değil. Kapsama uyup uymadığına karar verilecek.
> Bu dosya yalnızca incelemek için; birleştirmeden önce silinmeli.

Tarih: 25 Aralık 2026. Başlarken hiçbiri için önceden açılmış bir issue yoktu. İhtiyaç, profil README'sinin altındaki tıklanabilir bölümden çıktı.

## Ne yapıldı

### 1. Terminal bloğu (Studio'da çalışıyor)

Kısa bir metni, GitHub'da linkleri çalışan `<pre>` bloğuna çeviriyor. Studio'da **Interactive CLI** sekmesinin altında düzenleme alanı, önizleme ve "Copy HTML" düğmesi var.

- Yeni: `lib/terminal-block.js`, `components/TerminalBlockEditor.jsx`, `tests/terminal-block.test.js`
- Değişen: `PreviewPanel.jsx`, `app/studio/page.jsx`, `lib/studio-config.js` (taslakta saklama), `lib/limits.js`, `lib/link-dock.js` (bir fonksiyon dışa açıldı), README'ler, CHANGELOG

### 2. Linkli kart (yalnızca kod, Studio'da düğmesi yok)

Aynı metinden temalı bir kart çiziyor. GitHub, SVG içindeki linkleri kapattığı için kartı yatay dilimlere bölüyor; linkli her satır ayrı bir görsel. İsteğe bağlı sırayla yazılma animasyonu var.

- Yeni: `lib/terminal-card.js`, `tests/terminal-card.test.js`
- Değişen: `lib/svg-exporter.js` (bir sabit dışa açıldı)
- Uygulamanın hiçbir yeri bu kodu henüz kullanmıyor. Şu an tek kullanıcısı profil README'si.

## Kapsamı ne kadar aştık

| Parça | GitFetch'e uygunluğu |
|---|---|
| Terminal bloğu | Uygun: Studio'ya bir dışa aktarma seçeneği daha ekliyor |
| Linkli kart | Sınırda: yeni bir çıktı türü, birden çok dosya üretiyor ve Studio'dan alınamıyor |

`/api/svg` ve `/api/badge` uçlarına dokunulmadı, mevcut README kartları etkilenmez. Mevcut ekranda değişen tek yer, Interactive CLI sekmesinde terminalin artık dikeyde ortalanmaması ve altına yeni bölümün gelmesi.

## Karar verilecekler

- [ ] Terminal bloğu GitFetch'e girsin mi?
- [ ] Linkli kart girsin mi, yoksa yalnızca profil için mi kalsın? İki iş ayrı commit'te, kart tek başına çıkarılabilir.
- [ ] Girecekse kart nasıl sunulsun: Studio'dan indirme mi, satır başına bir API ucu mu?
- [x] İnceleme için issue açıldı: [#23](https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/23)
- [ ] Kart girecekse README'ler ve CHANGELOG'a eklensin (şu an yalnızca terminal bloğu yazılı).

## Bilinen sınırlar

- Kart telefonda küçülüyor, yazılar zor okunuyor.
- Tarayıcı sayfayı küçülterek gösterince dilimlerin arasında ince çizgiler görülebiliyor.
- Dilimler ayrı ayrı yüklendiği için yavaş bağlantıda parça parça belirebilir.
- Kartta her satır tek link taşıyor (satırdaki ilk link).

## Profil kartını yeniden üretmek

Aşağıdakini depo kökünde `kart.mjs` olarak kaydedip `node kart.mjs` ile çalıştırın. Çıkan `card/` klasörü profil deposuna, yazdırılan HTML de README'ye gider.

```js
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildTerminalCardHtml, buildTerminalCardSlices } from './lib/terminal-card.js';

const base = 'https://raw.githubusercontent.com/KULLANICI/KULLANICI/main/';
const script = `$ ls projects/
[Projem](https://github.com/KULLANICI/projem) :: ne işe yarar

$ cat contact.txt
Website :: [ornek.com](https://ornek.com/)`;

const slices = buildTerminalCardSlices(script, {
  themeKey: 'cyberpunk',
  title: 'projects & contact',
  animateTypewriter: true
});
mkdirSync('card', { recursive: true });
const files = slices.map(({ svg }, i) => {
  const hash = createHash('sha256').update(svg).digest('hex').slice(0, 8);
  const file = `card/${String(i + 1).padStart(2, '0')}-${hash}.svg`;
  writeFileSync(file, svg);
  return base + file;
});
console.log(buildTerminalCardHtml(slices, files));
```

Dosya adındaki kod, içerik değişince değişir; böylece GitHub'ın önbelleği eski görseli göstermez. Güncellerken bir önceki setin dosyalarını hemen silmeyin: GitHub sayfanın eski halini birkaç dakika daha gösterebiliyor ve silinen görseller kırık çıkıyor.
