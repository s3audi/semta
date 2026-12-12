# SemtaComTr

Semta Elektrik İnşaat’ın kurumsal sitesi. Ana sayfa ve Referanslar sayfası Cloudflare Worker üzerinden sunulur. Logo, referanslar ve düzenlenebilir site metinleri Worker’a bağlı R2 alanında saklanır.

## Cloudflare yayını

Workers Builds deposu `s3audi/semta`, üretim dalı `main`, kök dizin `/` ve Worker adı `semta` olarak yapılandırılır. Dağıtım komutu `npx wrangler deploy`; Wrangler derleme komutunu ve `BUCKET` R2 bağlantısını `wrangler.jsonc` dosyasından okur.

Yönetimi açmak için Worker’ın **Settings → Variables and Secrets** bölümüne en az 20 karakterlik bir `ADMIN_PASSWORD` secret değeri ekleyin. HTTPS üzerinden `/yonetim` adresine gidip kullanıcı adı olarak `semta` ve yapılandırdığınız parolayı girin. Site içindeki **Yönetim** düğmesi ve giriş yaptıktan sonra **Ctrl + Alt + Shift + E** aynı paneli açar. Önceki yayından alınan ayar JSON’u panelden içe aktarılabilir. Yönetimdeki R2 fotoğraf arşivi `semtasoft` deposunun `Semta/` klasörünü kullanır. JSON yedeği arşivdeki görsellerin adreslerini saklar.

Yerel deneme için `npx wrangler dev` çalıştırın. Yerel yönetim parolası, Git dışında tutulan `.dev.vars` dosyasında tanımlanabilir.

Ana sayfa slaytları ve öne çıkan referans görselleri aynı R2 klasöründe barındırılır. Referans listesi [Semta Elektrik](https://www.semtaelektrik.com/referanslar) sayfasından düzenlenmiştir. Varsayılan görseller ilk isteklerinde R2’ye aktarılır.

Hizmetlerimiz, Kurumsal ve İletişim bağımsız sayfalardır. İletişim formu mesajları, yönetim panelindeki **İletişim mesajları** kutusunda listelenir. İleti kayıtları site ayarlarıyla aynı özel R2 bağlantısında ayrı bir önek altında tutulur.
