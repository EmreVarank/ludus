<h1 align="center">Ludus · Arenanın Yükseleni</h1>

<p align="center">Antik Roma'da geçen, sıra tabanlı bir gladyatör RPG'si.<br>Arenada yüksel, şehirde geçimini sağla, verdiğin kararlarla yaşa.</p>

![Sabah vakti şehir: arena, altı dükkân ve meydandaki halk](docs/ekran/sehir.webp)

Adı duyulmamış bir gladyatörsün. Kesende birkaç altın, önünde altı rakip var. Gündüz çalışır, talim yapar, pazarlık edersin. Hazır olduğunda demir kapı kalkar ve kuma çıkarsın.

Oyun tamamen Türkçe. Tarayıcıda çalışır; hesap, kurulum veya internet istemez.

## Her tur bir akıl oyunu

![Selene ile düello: can, zırh, odak ve denge göstergeleri, altta hamleler](docs/ekran/duello.webp)

Dövüş sıra tabanlıdır, acele etmen gerekmez. Rakibinin hamlesini önceden görmezsin ama alışkanlıklarını öğrenirsin: kim gard aldıktan sonra hızlı vurur, kim ağır darbeden sonra kalkanının arkasına çekilir?

- **Hızlı vur** odak kazandırır, **Ağır vur** odağını harcayıp sert vurur, **Savuştur** ağır darbeyi durdurup karşılık verir.
- **Zırh** canından önce hasar alır. **Dengesi** bozulan rakip o tur vuramaz, bitirici darbe için açık kalır.
- **Tribün** iyi dövüşü sever. Coşku dolunca dövüşe onun da katkısı olur.

![Ağır vuruş isabet ediyor: 120 hasar](docs/ekran/darbe.webp)

Maçın şartını da sen seçersin. Olağan bir maçla yetinebilir ya da daha büyük kese için "Kanlı kum" gibi riskli kurallara girebilirsin.

![Arena menüsü: rakip Selene ve üç maç seçeneği](docs/ekran/arena-menusu.webp)

## Kendi gladyatörün

![Karakter oluşturma ekranı](docs/ekran/gladyatorunu-yarat.webp)

Yüzünü, saçını, bedenini ve dövüş tarzını seç. Seviye atladıkça sekiz özelliğe puan dağıt, üç dövüş yolunda ilerle:

| Yol | Tarzı | Açtığı hamle |
| --- | --- | --- |
| **Kalkan** | Bekle, dayan, devir. | Kalkan darbesi |
| **Kılıç** | İlk vuran, son vuran. | Kasırga |
| **Kum** | Kural mı? Hangi kural? | Kum savur |

![Dövüş yolları: üç yolda on iki yetenek](docs/ekran/dovus-yollari.webp)

Silah ve zırhlar bronzdan tanrısala yedi seviyedir. Kuşandığın her parça şehirde de arenada da üzerinde görünür.

![Rufus'un zırhçı dükkânı](docs/ekran/zirhci.webp)

## Yaptığını unutmayan bir şehir

Yendiğin rakibe saygı mı gösterirsin, onu tribünün önünde aşağılar mısın? Rufus'u çatlak zırh için uyarır mısın, bilgiyi bahisçiye mi satarsın?

| Arenada | Meydanda |
| --- | --- |
| ![Zaferden sonra: saygı göster ya da aşağıla](docs/ekran/saygi-ya-da-asagilama.webp) | ![Meydan olayı: Çatlak göğüslük](docs/ekran/meydan.webp) |

- **Adın yayılır.** İyiliğin indirim getirir. Kötü şöhretin halkı kaçırır, ustalar en iyi parçalarını sana satmaz.
- **Kişiler hatırlar.** Dükkân sahipleri, halk ve rakip gladyatörler onlara yaptığını unutmaz. Kırdığın bir rakip karşına daha öfkeli çıkar.
- **Kararların devamı gelir.** Bazı seçimler ertesi gün kapını çalar.

## Arenanın dışında da hayat var

![Livia'nın tavernası](docs/ekran/taverna.webp)

Livia'nın tavernasında dolaş, müşterilerin dertlerini dinle. Hamamda toparlan, Titus'la talim yap, berberde saçını değiştir. Kesen boşsa bir vardiya çalış: ocakta kılıç döv, masalara servis yap, merhem hazırla.

| Bruno'nun ocağında bir vardiya | Gece şehir |
| --- | --- |
| ![Demirci mini oyunu](docs/ekran/demirci-ocagi.webp) | ![Gece vakti şehir](docs/ekran/gece.webp) |

Gün ilerledikçe ışık değişir, gece sokaklar tenhalaşır. Şehrin ve arenanın kendi özgün müzikleri vardır.

## Hemen oyna

1. Bu sayfada **Code → Download ZIP** ile projeyi indir ve klasörü çıkar.
2. `portable/Ludus.html` dosyasını güncel Chrome veya Edge ile aç.

Oyun bilgisayar için tasarlandı. 3D sahneler WebGL 2 ister, yoksa oyun 2D çizimlerle sürer. İlerlemen tarayıcına kaydedilir. Yedek almak için **Ayarlar → Dışa aktar** seçeneğini kullan.

## Geliştirme

Node.js 22.18+ veya 24 LTS ile:

```sh
npm ci
npm run dev
```

TypeScript, Three.js, Canvas 2D ve Vite ile yazıldı. Ayrıntılar [geliştirme rehberinde](docs/gelistirme.md), planlar [yol haritasında](ROADMAP.md), kullanılan kaynaklar [ASSETS.md](ASSETS.md) dosyasında.
