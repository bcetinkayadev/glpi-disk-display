# Disk Display for GLPI

[English](README.md) · **Türkçe**

GLPI Bilgisayarlar listesinde C ve D sürücülerinin doluluk oranlarını mevcut envanterden gösterir.

[Kurulum ZIP’i](https://github.com/bcetinkayadev/glpi-disk-display/releases/download/v1.0.2/glpi-disk-display-1.0.2.zip) · [SHA-256](https://github.com/bcetinkayadev/glpi-disk-display/releases/download/v1.0.2/glpi-disk-display-1.0.2.zip.sha256) · [Sürüm geçmişi](CHANGELOG.md)

| Sürüm | Eklenti dizini | Yerel test ortamı |
| --- | --- | --- |
| `1.0.2` · Ön sürüm | `opsdiskdisplay` | GLPI 12.0.2 · PHP 8.4 · MariaDB 11.8 |

## GLPI ekranı

![Bilgisayar listesinde sürücü doluluğu](docs/images/drives.png)

DEMO-PC-04 üzerinde C sürücüsü %94, D sürücüsü %46 dolu. İkinci sürücü kaydı olmayan bilgisayarlarda tek satır görünür. Soldaki durum işaretlerini Agent Control, bağlantı düğmelerini RDP Shadow ekler.

*GLPI 12.0.2 · Türkçe arayüz · Örnek veriler*

## İlk kullanım

Bilgisayarlar listesini aç ve sürücünün üzerine gel. Kullanılan, boş ve toplam alanı cihazın disk sekmesiyle karşılaştır. Çubuk %80’de sarıya, %90’da turuncuya ve %95’te kırmızıya döner. Bulunmayan sürücü için çubuk gösterilmez.

## Kurulum

Disk envanteri bulunan bir bilgisayar ve kaydı okuma yetkisi olan bir profil.

1. GLPI dosyalarını ve veritabanını yedekle. Önce bir test ortamı kullan.
2. Sürüm ekindeki `glpi-disk-display-1.0.2.zip` dosyasını indir ve SHA-256 değerini yanındaki dosyayla karşılaştır.
3. ZIP’i GLPI’nin `plugins/` dizinine aç. `plugins/opsdiskdisplay/setup.php` doğrudan bu konumda olmalı.
4. GLPI eklenti yönetiminden kur ve etkinleştir. Arayüz metinleri Türkçedir.

## Yetkiler ve veriler

Her istekte en fazla 250 bilgisayar kimliği işlenir. Her kaydın okuma yetkisi denetlenir. Eklenti envanter tablosu oluşturmaz. Sütunu kaldırmak için eklentiyi devre dışı bırakıp listeyi yenile.

## Güncelleme ve geri dönüş

Aynı eklenti anahtarını kullanan kurulumda önce eklentiyi devre dışı bırak. Eski klasörü sakla ve yeni paketi temiz bir dizine aç. GLPI’nin güncelleme adımını çalıştırıp tekrar etkinleştir. Geri dönmek için birbiriyle uyumlu dosya ve veritabanı yedeğini birlikte yükle.

Önceki kurulum farklı bir anahtar kullanıyorsa tablo ve ayarları otomatik taşınmaz. Eski kurulumu kaldırmadan önce verileri test kopyasında doğrula. `archive/` etiketleri sürüm karşılaştırması içindir.

## Doğrulama

Yerel ve boş bir GLPI kurulumunda eklenti kurulumu ve etkinleştirme denendi. Gerçek cihaz, posta, dizin hizmeti ve kullanıcı oturumu gerektiren işlemleri kendi deneme ortamında doğrula.

[Değişiklikler](CHANGELOG.md) · [Güvenlik](SECURITY.md) · [Katkı](https://github.com/bcetinkayadev/glpi-disk-display/blob/main/CONTRIBUTING.md) · [Lisans](LICENSE)
