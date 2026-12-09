-- ============================================================================
-- Ehliyet Hocam — ADIM 2: Deneme Sınavı Kopyalarının Özgün MEB Havuz Sorularıyla Değiştirilmesi
-- NOT: Bu dosyayı ÖNCE 2026_12_01_question_quality_fixes.sql çalıştırıldıktan SONRA çalıştırın.
-- İçerik: 150 deneme içi kopya slotu (GS 15'in 50/50 kopyası dahil) aynı kategoriden
--         benzersiz MEB havuz sorularıyla değiştirilir; eski kopyalar pasife alınır.
-- Sonuç : 15/15 deneme tam 50 benzersiz soru (toplam 750 benzersiz deneme sorusu, 0 tekrar)
--         ve her denemede 23 Trafik / 12 İlk Yardım / 9 Motor / 6 Trafik Adabı korunur.
-- ============================================================================

BEGIN;

-- Güvenlik yedeği
CREATE TABLE IF NOT EXISTS public.exam_questions_backup_2026_12 AS TABLE public.exam_questions;

-- 1) Deneme sınavlarındaki kopya slotlarını aynı kategoriden benzersiz havuz sorusuna yönlendir
-- [Gerçek Sınav Simülasyonu 1 #24 | ilkyardim] İlk yardımın temel amacı aşağıdakilerden hangisidir?  ==>  Vücudumuzda belli bir işlevi yerine getirmek amacıyla bir araya g
UPDATE public.exam_questions SET question_id = '1926f289-8a14-4cc7-81e3-7247bae0bdc7'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = 'fa02a525-876b-4c1a-b2ae-2def6286ab5c'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #29 | ilkyardim] Kısmi solunum yolu tıkanması olan, öksürebilen ve nefes alabilen   ==>  Hangi durumdaki kazazedeye, göğüs kemiği 5 cm aşağıya inecek şeki
UPDATE public.exam_questions SET question_id = '4543c7fc-0671-4fa9-8b39-4569616a8883'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = '50107af5-7fa7-4403-b7ad-cde6e4b228e5'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #33 | ilkyardim] Delici göğüs yaralanması olan bilinci açık kazazedeye hangi pozis  ==>  Aşağıdakilerden hangisi burkulma belirtilerinden biri değildir?
UPDATE public.exam_questions SET question_id = '5de0da4d-add2-41fb-9b07-6a74e9c81095'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = '7ce0c7f8-d698-4c75-92f2-34fa6043eb55'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #36 | motor] Akünün görevi aşağıdakilerden hangisidir?  ==>  Aşağıdakilerden hangisi motorda yapılan ayarlardan birisidir?
UPDATE public.exam_questions SET question_id = '04e5aa98-1972-4af6-9bdc-139c87061c92'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = 'c219f85e-6134-4a69-846b-504dc9ece604'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #39 | motor] Motor soğutma suyunun donmasını önlemek için radyatöre aşağıdakil  ==>  Akünün iki kutup başına, aynı anda madeni bir parça dokundurulurs
UPDATE public.exam_questions SET question_id = '1fbf0095-280c-47c3-837e-3c3c44ef7139'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = '51645af7-aef6-42ab-bea2-8b53a103f5e9'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #40 | motor] Lastik hava basınçlarının normalden düşük olması aşağıdakilerden   ==>  Akünün elektrolit seviyesi hangisindeki gibi olmalıdır?
UPDATE public.exam_questions SET question_id = '4ed33260-5df5-418a-b8ee-b5eaf23e7dbd'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = '44a758f5-0516-4edb-91fc-afecbf5ed411'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #42 | motor] Yakıt sisteminde kirli yakıt bulunması motorun nasıl çalışmasına   ==>  Donmayı önlemek için radyatöre ne konulur?
UPDATE public.exam_questions SET question_id = '56aa399f-9313-4ba3-af5e-e722d85909cf'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = '1f510a4f-c1b5-464e-aeac-f523c96416a7'::uuid;
-- [Gerçek Sınav Simülasyonu 1 #48 | adap] Geçme yapan araca yavaşlayarak kolaylık sağlayan sürücü trafikte   ==>  Karlı havada zincir takmaya çalışan bir sürücünün sorununa, bu ko
UPDATE public.exam_questions SET question_id = '08c26b8f-6eab-4ffb-9bad-c0e9a5a0fe15'::uuid WHERE exam_id = 'c39f7e71-db60-4c0f-aedd-e03cc36c9d36'::uuid AND question_id = '0c0f72ed-edb7-4032-abfb-123651895121'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #11 | trafik] Yokuş aşağı uzun inişlerde sürekli fren kullanılması hangi riski   ==>  Kara yollarında kullanılabilen motorlu, motorsuz ve özel amaçlı t
UPDATE public.exam_questions SET question_id = '0815197b-d8a0-41f9-a5ef-d5f23b2dbb29'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '8fb0e36a-c97d-46af-b11e-73cfa3943d97'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #13 | trafik] Aşağıdakilerden hangisi geçiş üstünlüğüne sahip araca yol verirke  ==>  I. Arkadan çarpma II. Kavşaklarda geçiş önceliğine uygun hareket 
UPDATE public.exam_questions SET question_id = '24f7c00e-cf18-4155-95cc-d11ceca8ff8e'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '816c6b56-13ef-4c0c-85b2-9cc704e511a1'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #21 | trafik] Araç kullanırken cep telefonuyla ilgilenmek neden tehlikelidir?  ==>  Belirli araçların, can ve mal güvenliğini tehlikeye sokmamak şart
UPDATE public.exam_questions SET question_id = '31a6398f-01a3-4cbb-a56e-9e83024909de'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '3adfcf54-90df-4dd3-8486-12a240e685fc'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #22 | trafik] Aşağıdakilerden hangisi çevreye duyarlı sürüş davranışıdır?  ==>  Aşağıdakilerin hangisinde dönüş ışıklarının kullanılması zorunlu 
UPDATE public.exam_questions SET question_id = '3c645f3e-69d8-4910-8383-a12c597e1737'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '59d818f0-0740-4137-b175-3e4936118435'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #23 | trafik] Kontrolsüz demir yolu geçidine yaklaşan sürücü nasıl davranmalıdı  ==>  'Düşük Banket' tehlike uyarı işaretini gören sürücü aşağıdakilerd
UPDATE public.exam_questions SET question_id = '57756e30-5bba-422d-96d7-c98a7d9cd954'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '245028b2-b08e-401a-ae11-e1beeaed86cc'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #26 | ilkyardim] Tam solunum yolu tıkanması olan bilinçli yetişkinde hangi uygulam  ==>  Köprücük kemiği kırıklarında yaralının hangi bölgesi tespit edili
UPDATE public.exam_questions SET question_id = '657bbc08-e2c3-4ecb-b96a-2bed730d8249'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'a153cd52-da2d-43b0-b91f-f3667000dfc2'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #28 | ilkyardim] Yanıkta aşağıdakilerden hangisinin yapılması yanlıştır?  ==>  Aşağıdakilerden hangisi solunum durmasının belirtilerinden biri d
UPDATE public.exam_questions SET question_id = '6a221eae-1b08-4851-9c48-1c1660f2fed6'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'bd6accc2-772b-4047-b8d9-2f7772053862'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #30 | ilkyardim] Burun kanamasında doğru ilk yardım uygulaması hangisidir?  ==>  Kaza yerindeki araçtan, yaralının çıkarılmasında ilk aşama aşağıd
UPDATE public.exam_questions SET question_id = '8ed055dc-9288-4183-88ed-d4e5aa875cf3'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'd4fb808c-4011-4ed8-857b-5cb1bb4cd3a3'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #31 | ilkyardim] Zehirlenme şüphesi olan kişiye bilinçsizce kusturma yaptırmak ned  ==>  Şok pozisyonunda, kazazedenin bacakları kaç cm kadar yukarı kaldı
UPDATE public.exam_questions SET question_id = '9225965d-2cd9-43c0-9b86-c2f6cab83bf8'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '71ccb094-3c6a-45e6-8c99-42e10cf182da'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #37 | motor] Motor yağının temel görevi aşağıdakilerden hangisidir?  ==>  • Lastik hava basınçlarının düşük olması • Araçta yapılması gerek
UPDATE public.exam_questions SET question_id = '79c97149-c819-42bd-a233-ab8ed82b2bff'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'e36e3a67-2c38-4947-9fae-cdf189013411'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #38 | motor] Fren pedalının normalden daha yumuşak hissedilmesi neyin belirtis  ==>  Araçta çalışmayan bir elektrik sistemi olduğu zaman ilk kontrol e
UPDATE public.exam_questions SET question_id = '88fd1eee-3699-484c-b8e9-6a3820e30351'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'b0dabc56-a772-4aee-8d84-ddd621473a07'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #40 | motor] Alternatörün görevi aşağıdakilerden hangisidir?  ==>  Aşağıdakilerden hangisi virajlarda çekici tekerleklerin farklı hı
UPDATE public.exam_questions SET question_id = 'a273a9aa-9f45-4b70-9602-f6d2e646ac56'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '7399ac07-acba-4a4b-8975-fb3eb39eaa42'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #42 | motor] Direksiyonun belli hızlarda titremesi aşağıdakilerden hangisine i  ==>  Yanmış gazları, yanma odalarından egzoz borusuna aktaran motor pa
UPDATE public.exam_questions SET question_id = 'd654fffd-422a-4e35-9f1e-d4484536c56c'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '0bc496d0-654b-4e31-b7db-cca427cdea07'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #44 | motor] Egzozdan yoğun siyah duman çıkması neyin belirtisi olabilir?  ==>  Motor çalışır durumda iken aracın gösterge panelinde akü şarj ika
UPDATE public.exam_questions SET question_id = '133b8db1-a85f-4a49-a76b-88ecf8ceddff'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'ba377ba3-7444-481e-9036-a129c640d7a2'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #46 | adap] Agresif sürücüyle karşılaşan kişinin doğru davranışı hangisidir?  ==>  Bir olay ya da durumda, karşımızdaki kişi hakkında herhangi bir y
UPDATE public.exam_questions SET question_id = '6d39957c-7c0d-451e-9f0b-21558612f5d7'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'de3d3ba9-a32a-4349-999a-af7a2d5ec564'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #47 | adap] Trafikte haklı olmak ile güvenli davranmak çatışırsa sürücü neyi   ==>  Öndeki araç yol kenarına park etmeye çalışırken arkadan gelen diğ
UPDATE public.exam_questions SET question_id = '75cc2492-e27a-4fb1-ac82-bb96e5b575e4'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'a930c5b7-f5ae-4d20-a4ea-625dc98b5014'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #48 | adap] Kaza yerinde gereksiz kalabalık yapmamak hangi değere örnektir?  ==>  Aşağıdaki temel değerlerden hangisini içselleştirmiş bir sürücü, 
UPDATE public.exam_questions SET question_id = 'a03c0db9-a50a-48f3-af05-5e37f0584ada'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = 'cfe5b7ad-e925-4b77-8602-36b21488d027'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #49 | adap] Yaşlı veya engelli bir yayanın geçişini beklemek hangi davranışa   ==>  Trafik adabı; I. Denetim ve ceza korkusuyla yazılı kurallara uyma
UPDATE public.exam_questions SET question_id = 'b1499666-e2f1-4b35-a7b8-89449b822228'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '5a01a0a2-783f-48c3-9e1c-196e65acce25'::uuid;
-- [Gerçek Sınav Simülasyonu 10 #50 | adap] Uzun yolculukta yorgunluk hisseden sürücü ne yapmalıdır?  ==>  Aşağıdaki davranışlardan hangisi trafik adabına sahip bir sürücü 
UPDATE public.exam_questions SET question_id = '09205e4e-909a-4e19-b3de-dc8cd0bb9075'::uuid WHERE exam_id = 'ee890fa4-d390-49d0-b14f-f22af87fe661'::uuid AND question_id = '16d24cea-d3f3-4b31-8605-ca350ab056b4'::uuid;
-- [Gerçek Sınav Simülasyonu 12 #24 | ilkyardim] İlk yardımın öncelikli amacı aşağıdakilerden hangisidir?  ==>  Bir kişinin asit-baz veya bilinmeyen bir kimyasal sıvıyı yeni içt
UPDATE public.exam_questions SET question_id = 'a77bd14c-1f47-4aca-884f-992e1bacebe8'::uuid WHERE exam_id = '6b0e9ea2-024b-4d87-91f9-2dd954a005df'::uuid AND question_id = '97a045c0-b34a-498e-a1b7-5c90e3de21a6'::uuid;
-- [Gerçek Sınav Simülasyonu 14 #02 | trafik] Kırmızı ışıkta sürücünün yapması gereken aşağıdakilerden hangisid  ==>  Tehlikeli eğimli yollarda karşılaşma hâlinde; çıkan aracın geçişi
UPDATE public.exam_questions SET question_id = '60429305-5f8f-4174-9ea1-b44dbe9d884e'::uuid WHERE exam_id = 'bedf1686-c9dd-420f-9bc8-05a6c5063525'::uuid AND question_id = 'b4017c17-cc43-4c3a-9524-6e19c61047a4'::uuid;
-- [Gerçek Sınav Simülasyonu 14 #17 | trafik] Trafik işaret levhaları ne için kullanılır?  ==>  I. Dönüş ışıklarının "geç" anlamında kullanılması yasaktır. II. S
UPDATE public.exam_questions SET question_id = '674dd099-04c9-44b7-96d9-73a43773a4c2'::uuid WHERE exam_id = 'bedf1686-c9dd-420f-9bc8-05a6c5063525'::uuid AND question_id = '8a767b3a-e3cd-43c0-8b3f-239ec6fd8ba1'::uuid;
-- [Gerçek Sınav Simülasyonu 14 #23 | trafik] Aşağıdakilerden hangisi araç kullanırken yapılmamalıdır?  ==>  Aşağıdaki trafik işaret levhalarından hangisi, sürücünün tali yol
UPDATE public.exam_questions SET question_id = '68aecca4-3960-4bb7-9305-f0d2e9711374'::uuid WHERE exam_id = 'bedf1686-c9dd-420f-9bc8-05a6c5063525'::uuid AND question_id = '6147389e-efb1-4bb8-86a4-942a1e538067'::uuid;
-- [Gerçek Sınav Simülasyonu 14 #25 | ilkyardim] İlk yardımın amacı aşağıdakilerden hangisidir?  ==>  Şoka girmiş bir kazazedede kanın, beyin ve hayati organlara taşın
UPDATE public.exam_questions SET question_id = 'ab3a0163-2426-42aa-a0e6-073c1c4b9445'::uuid WHERE exam_id = 'bedf1686-c9dd-420f-9bc8-05a6c5063525'::uuid AND question_id = 'e6301934-84f8-47cb-a03b-b140fdc35273'::uuid;
-- [Gerçek Sınav Simülasyonu 14 #39 | motor] Aracın frenleriyle ilgili bir sorun varsa ne yapılmalıdır?  ==>  Yağmurlu havada, sileceklerin camı yeteri kadar temiz silememesin
UPDATE public.exam_questions SET question_id = '1a1fe1fe-68b6-4138-ad7f-c2131a3204ca'::uuid WHERE exam_id = 'bedf1686-c9dd-420f-9bc8-05a6c5063525'::uuid AND question_id = '5c1336b8-ea84-4ebb-914f-aebc66e29ea2'::uuid;
-- [Gerçek Sınav Simülasyonu 14 #40 | motor] Lastik hava basıncı düşük olursa aşağıdakilerden hangisi olabilir  ==>  Akü sülfürik asit içerdiğinden, gözlere ve cilde herhangi bir biç
UPDATE public.exam_questions SET question_id = '2196ffb0-41a8-4c86-9e65-8e635770c409'::uuid WHERE exam_id = 'bedf1686-c9dd-420f-9bc8-05a6c5063525'::uuid AND question_id = 'b1acc50c-cbb1-4049-83a7-b1c280a8f1ea'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #01 | trafik] Şekle göre kontrolsüz kavşakta ilk geçiş hakkı hangi araca aittir  ==>  70 km/saatlik hızla, arka arkaya seyreden iki araç arasındaki mes
UPDATE public.exam_questions SET question_id = '6c844409-b28a-4ec6-81f5-ad8a69939619'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'dc0acc7a-b49e-4ede-a3f0-e321efa7ffd0'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #03 | trafik] Aşağıdakilerden hangisi emniyet kemeri kullanmanın faydalarındand  ==>  Uyuşturucu veya uyarıcı madde aldığı tespit edilen sürücünün sürü
UPDATE public.exam_questions SET question_id = '83b58b29-7269-4f98-ab6c-91b11d5871bb'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '900d3f2e-ef7d-4d92-a010-bcd378d00c34'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #04 | trafik] Yol üzerinde bulunan devamlı çizgi neyi belirtir?  ==>  Aşağıdakilerden hangisi geçiş üstünlüğüne sahip araçlardandır?
UPDATE public.exam_questions SET question_id = '9833c0af-d755-4a1b-80b0-ff962d793e17'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '04501ddd-fbe1-4dbb-a929-10b6ddc9da16'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #05 | trafik] Şekildeki durumda sürücünün en doğru davranışı hangisidir?  ==>  Otobüs, kamyon, minibüs, kamyonet ve çekicilere bir yaş sonunda v
UPDATE public.exam_questions SET question_id = 'a19fd242-985b-40b2-88fa-01d9dece0e59'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'c8431df7-ccc6-4be0-b5b1-24f5afbbeaf9'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #06 | trafik] Sollama yapmadan önce aşağıdakilerden hangisi mutlaka kontrol edi  ==>  Öndeki aracı geçme ile ilgili aşağıdaki bilgilerden hangisi yanlı
UPDATE public.exam_questions SET question_id = 'e4811f20-4397-460e-ab18-2ea2683cf25b'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'e9d58d87-6f05-4ae0-a3db-7e69d285e00f'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #07 | trafik] Gece araç kullanırken karşıdan araç geliyorsa hangi far kullanılm  ==>  Aksine bir işaret yoksa, dönüş yaparak doğrultu değiştirecek olan
UPDATE public.exam_questions SET question_id = 'ef165fc0-56b9-4a88-a86a-971b0ccdcf34'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '0bd43fb0-9658-47bb-85b7-05b565e84922'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #08 | trafik] Aşağıdakilerden hangisi hızın azaltılmasını gerektirir?  ==>  Emniyet Genel Müdürlüğünün yetki alanı dışındaki yerlerde, trafiğ
UPDATE public.exam_questions SET question_id = '0a1db16e-1c35-4327-942c-67947f6e9416'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'db345a28-a4d2-4b78-936b-c9e452e0ecd2'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #09 | trafik] Şekildeki hemzemin geçitte sürücünün yapması gereken hangisidir?  ==>  Çok şeritli yollarda gidişe ayrılan şeritlerden hangisi devamlı o
UPDATE public.exam_questions SET question_id = '52583e42-401c-4cc3-8c79-69afc6d4b772'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '2ea87e28-7560-4c89-80bc-5e9cc8eb1011'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #10 | trafik] Aşağıdakilerden hangisi takip mesafesinin bırakılma nedenidir?  ==>  Her yılın 15 Kasım ile 15 Nisan tarihleri arasında yolcu ve eşya 
UPDATE public.exam_questions SET question_id = '79dd8e0c-282f-4437-b5aa-e416e01bb5a3'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '5b26725a-c0b5-4225-8a6b-dededdcb480a'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #11 | trafik] Sürücünün kavşağa yaklaşırken yapması gerekenlerden biri aşağıdak  ==>  Kavşakta trafik görevlisi, trafik levhası ve ışıklı işaret cihazı
UPDATE public.exam_questions SET question_id = '87626241-1281-4dae-93d9-7e7c8fb10afd'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '442c22a8-292f-4c6e-b22e-7ac0daa467f3'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #12 | trafik] Park ederken aşağıdakilerden hangisi yapılmalıdır?  ==>  Işıklı trafik işaret cihazında kırmızı ile birlikte sarı ışığın y
UPDATE public.exam_questions SET question_id = '9a28a686-be6e-4cae-a881-dd1ec7ebe294'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'a4547d4c-fcff-481f-9950-f722a2e84a25'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #13 | trafik] Yağışlı havada aşağıdakilerden hangisi doğrudur?  ==>  Sürücülerin aşağıdakilerden hangisini yapması yasaktır?
UPDATE public.exam_questions SET question_id = 'a7d2df5c-5b92-4473-8692-0b9cf9eecd77'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '83c52885-122f-4136-8961-df98f49d317b'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #14 | trafik] Bir ambulans siren çalarak geliyorsa sürücü ne yapmalıdır?  ==>  Kamyon, kamyonet ve römorklarda yükle birlikte yolcu taşınırken a
UPDATE public.exam_questions SET question_id = 'b798329b-0591-423f-abde-dd4531e35e4a'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'e919a416-3252-43b5-8a46-5f8cb71c9905'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #15 | trafik] Aşağıdakilerden hangisi güvenli sürüş davranışıdır?  ==>  Aşağıdakilerden hangisi arızalı araç çekilirken uyulması gereken 
UPDATE public.exam_questions SET question_id = 'd6a521d7-dde2-443c-826b-c2a515508211'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '38ad9df6-7c9e-4476-ae9e-87aa30ddb0a0'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #16 | trafik] Yaya geçidine yaklaşırken görüş kapalıysa sürücü nasıl davranmalı  ==>  Göz muayenesine ilişkin esaslara göre hangi rahatsızlığı olanlar,
UPDATE public.exam_questions SET question_id = 'e88a42ee-b59c-4262-a6d6-b1403f2557c6'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '8a67ab44-215d-4246-85db-0b6672acad6c'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #18 | trafik] Aşağıdakilerden hangisi çevreyi koruyan sürücü davranışıdır?  ==>  Otomobilinin muayene zamanını öğrenmek isteyen sürücü, aşağıdaki 
UPDATE public.exam_questions SET question_id = '17168843-ff18-425c-a989-7bcfd82086e9'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'cbdb2126-2364-463d-894a-607be2cce3c0'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #19 | trafik] Kavşakta sola dönüş yapacak sürücünün hangisine dikkat etmesi ger  ==>  Geçiş üstünlüğüne sahip araç sürücüsü bu hakkı kullanırken aşağıd
UPDATE public.exam_questions SET question_id = '1ccd2195-3aaf-4b0e-aef3-b8390f63bb24'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '45b48bfd-b5c2-4a1b-b4d6-5fbe0a04a529'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #20 | trafik] Sisli havada aşağıdaki farlardan hangisi kullanılabilir?  ==>  Aksine bir işaret bulunmadıkça otoyolda minibüs ve otobüsler için
UPDATE public.exam_questions SET question_id = '1f09e4c2-05d4-4639-9b53-ce270c4293b6'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '63f260f6-c035-40e4-9b98-6cdee26fea96'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #21 | trafik] Bir aracın arkasından güvenli şekilde seyretmek için ne bırakılma  ==>  Trafik için kamunun yararlanmasına açık olan arazi şeridi, köprül
UPDATE public.exam_questions SET question_id = '1fb10a9d-258c-4cb1-8492-28b6cecdf05c'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'e052745d-49ec-4817-9084-fb8207a268aa'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #22 | trafik] Araç kullanırken cep telefonu ile mesajlaşmanın en önemli sakınca  ==>  Hız sınırlarını yüzde otuzdan fazla aşmak suretiyle ihlal edenler
UPDATE public.exam_questions SET question_id = '3645a1f8-8c00-4083-81c7-a5eca8f36d68'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'c0a36081-4470-4323-a804-6254ff97521e'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #24 | ilkyardim] Şekildeki ilk yardım uygulaması aşağıdakilerden hangisini gösterm  ==>  Aşağıdakilerden hangisi şok belirtilerindendir?
UPDATE public.exam_questions SET question_id = 'da62524e-bb4d-4e6a-8143-c4d9e9ab3337'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '6f07b7f4-a34c-42da-bef4-ef82b19b8928'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #25 | ilkyardim] İlk yardımın amacı aşağıdakilerden hangisidir?  ==>  Zorlama, çarpma, düşme veya çeşitli darbeler sonucu oluşan, eklem
UPDATE public.exam_questions SET question_id = 'f52397ed-794d-43ba-b636-8380288dd768'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'bc6b3770-2d7c-41fb-b670-94a1fe06b841'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #26 | ilkyardim] Dış kanamada ilk yapılacak işlem aşağıdakilerden hangisidir?  ==>  Aşağıdakilerden hangisi yarı oturuş pozisyonuna alınarak taşınabi
UPDATE public.exam_questions SET question_id = 'f78efba9-f5ce-453c-8588-1785a95fa8ad'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '6acd9930-ba9b-401d-8e91-0c21b5a7ff5e'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #27 | ilkyardim] Şekildeki uygulama aşağıdakilerden hangisidir?  ==>  Aşağıdakilerden hangisi delici karın yaralanması olan kazazedeye 
UPDATE public.exam_questions SET question_id = '17970aaf-c66c-4765-838b-ca55f8241fce'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '559d5264-2207-40c1-ba7a-a7ac9049e496'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #28 | ilkyardim] Burun kanamasında kişi nasıl tutulmalıdır?  ==>  Kazazedeyi araçtan çıkarırken aşağıdakilerden hangisine dikkat ed
UPDATE public.exam_questions SET question_id = '18846c30-3073-4529-8cb6-57a3b1a52f30'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '5c40f9d0-7a99-489a-bbd6-f1ea21547088'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #29 | ilkyardim] Bilinçsiz ama solunumu olan yaralıya hangi pozisyon verilir?  ==>  Bayılma sırasında aşağıdaki sistemlerden hangisinin faaliyeti dur
UPDATE public.exam_questions SET question_id = '3c69960e-a9d9-408d-bf49-5c6a935a0c3e'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'ec1099c3-1c14-48d2-a791-7eb847a0482b'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #30 | ilkyardim] Şekilde görülen uygulama hangi durumda kullanılır?  ==>  Aşağıdaki organlardan hangisi göğüs boşluğunda bulunur?
UPDATE public.exam_questions SET question_id = '8427fdff-e9d0-4400-bf75-e244bded9e12'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'ec2fad46-fa85-40bf-bc14-24f58d0ff4c7'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #31 | ilkyardim] Yanıkta ilk yardım olarak aşağıdakilerden hangisi yapılır?  ==>  Hangi durumdaki yaralı sağlık kuruluşuna taşınmada birinci derece
UPDATE public.exam_questions SET question_id = '91ee5b29-6856-4379-b1dc-f811d6e4667e'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '4eb33d02-68cb-473d-893a-ff092c5af4d0'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #32 | ilkyardim] Kırık şüphesi olan bölge için hangisi doğrudur?  ==>  Yetişkinlere yapılan dış kalp masajı uygulamasıyla ilgili olarak 
UPDATE public.exam_questions SET question_id = '93c2f64c-5bf5-4da3-bbc9-83ce5d97f5ea'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'b488d5ee-d161-4802-9624-fbb2f565a32e'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #33 | ilkyardim] Şok belirtileri gösteren yaralı için hangisi uygundur?  ==>  Beyne giden kan akışının azalması sonucu oluşan kısa süreli, yüze
UPDATE public.exam_questions SET question_id = '9c54f305-7550-4515-a547-34e5d9eb6094'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '6c1ac2b8-53a8-4d71-94fb-52ccbbad52ad'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #34 | ilkyardim] Sindirim yoluyla (ağızdan) zehirlenen ve bilinci kapalı olan bir   ==>  Sıcak çarpması sonucu oluşan bitkinliğin esas sebebi aşağıdaki du
UPDATE public.exam_questions SET question_id = 'b7cec83d-575e-4a21-954d-c98899cde83c'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '38375cb9-7158-477f-a1f4-a368c96f7c60'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #35 | ilkyardim] İlk yardımcının olay yerindeki ilk görevi nedir?  ==>  Güneş çarpması olan kişiye aşağıdaki uygulamalardan hangisi yapıl
UPDATE public.exam_questions SET question_id = '09cff252-a236-4bfc-83ef-a4f64c97cc51'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'a9bf3581-6e21-4f97-9ed6-2522cf39368b'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #36 | motor] Motor yağı ne işe yarar?  ==>  Aşağıdakilerden hangisi motorda normal yanma olmamasının sebepler
UPDATE public.exam_questions SET question_id = '77943806-af1f-416f-8a50-e1e301387319'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '548b6c8e-f96d-4fe5-a9ee-22afef9d89ec'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #37 | motor] Hararet yapan bir araçta aşağıdakilerden hangisi doğru davranıştı  ==>  Araç üzerinde bir elektrikli alıcı çalışmadığında ilk bakılacak y
UPDATE public.exam_questions SET question_id = '7b22fa08-a205-4c4a-b6f2-43bdc7c9ce61'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '98a1621f-4049-4bad-add6-c13e75920a05'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #38 | motor] Şekildeki kırmızı uyarı lambası neyi gösterir?  ==>  Aşağıdakilerden hangisi bujilerin ayarsız oluşu veya aşınmasına b
UPDATE public.exam_questions SET question_id = '8a89c56d-0b2b-44eb-9bd0-63b3ec7c342b'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '850e8d93-8e44-43d8-8f9a-42ca85818a40'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #41 | motor] Şekilde sol taraftaki lastik ile sağ taraftaki lastik karşılaştır  ==>  Aracın gösterge panelinde iç içe geçmiş iki kırmızı üçgen sembolü
UPDATE public.exam_questions SET question_id = 'ddf1aaa2-aece-42f5-bdb5-b5ee0f1bc1c0'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'd4c01b06-ef91-41e3-85b6-3be1deb07ffc'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #42 | motor] Akünün görevi aşağıdakilerden hangisidir?  ==>  Akü başka akü ile takviye yapılacaksa kutup başları nasıl bağlanı
UPDATE public.exam_questions SET question_id = '940b8877-0a20-4bd5-8a93-78d841bed9b2'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '05fe4692-d910-47d5-9c7c-f8d70848c49c'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #43 | motor] Araçta yakıt azalınca ne yapılmalıdır?  ==>  Taşıtlardaki süspansiyon sisteminin görevi aşağıdakilerden hangis
UPDATE public.exam_questions SET question_id = '98448cd7-d22f-41ee-bd7f-27f01a56d33d'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '57918f5d-0a85-4805-9f07-40ed0ad51b80'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #44 | motor] ABS’nin temel yararı nedir?  ==>  Aşağıdakilerden hangisi, aracın sağa veya sola dönüşünde etraftak
UPDATE public.exam_questions SET question_id = '9ab06aca-8695-40ba-bae6-502dbee8a460'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '050d82c8-2bf7-45d0-ad07-191e38c4a519'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #45 | adap] Trafikte diğer sürücülere saygılı davranmak neyin göstergesidir?  ==>  Aşağıdaki değerlerden hangisine sahip olan sürücü, yoğun trafikte
UPDATE public.exam_questions SET question_id = '18a2c746-e088-42d4-9f9c-92fb790fdd67'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '948ce5f8-f4ea-44a0-b21e-9b6b59fdf710'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #46 | adap] Önündeki acemi sürücüye karşı en uygun davranış hangisidir?  ==>  Aşağıdakilerden hangisi sorumluluk duygusuna sahip bir sürücünün 
UPDATE public.exam_questions SET question_id = '87c3ffb9-90b5-475c-9993-f7a21ec8d164'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'f21cdd88-6991-42ea-8b9f-38ec3ddae572'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #47 | adap] Trafikte öfkelenen sürücünün en doğru davranışı hangisidir?  ==>  Trafikte kırmızı ışıkta beklerken ışık sarıya döner dönmez önünde
UPDATE public.exam_questions SET question_id = '97202819-925b-4af5-ad5f-449701fe058e'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '541b5dd8-ff6f-40a5-87cd-721dd0b3631a'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #48 | adap] Yayalara su sıçratmamak hangi davranışın örneğidir?  ==>  Bir sürücünün trafik içindeki istenmeyen durumlara öfkelenmesi ye
UPDATE public.exam_questions SET question_id = 'd9c0de84-8a5e-442a-bec4-d01265d131a3'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'decdd73f-6123-4a52-a85c-e03eb8ba8e31'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #49 | adap] Hatalı bir sürücü gördüğünüzde en uygun tutum hangisidir?  ==>  Aşağıdakilerden hangisi sürücülerde olması gereken davranışlardan
UPDATE public.exam_questions SET question_id = '38de5e67-7342-49cc-80ec-08315f8b2508'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = 'aceeab45-f0a7-4feb-8258-1508a7ded279'::uuid;
-- [Gerçek Sınav Simülasyonu 15 #50 | adap] Trafikte empati ne demektir?  ==>  Trafik içinde hatalı davranış sergileyen bir sürücüyü uyarmak aşa
UPDATE public.exam_questions SET question_id = '4c6a9763-bb38-4abe-9149-36b51f584290'::uuid WHERE exam_id = 'ac7e5f33-8746-4012-9df1-c4e6865c0fa0'::uuid AND question_id = '3695154e-6db6-4664-a7e3-4d4fe10a9808'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #16 | trafik] Araç kornasının aşağıdaki amaçlardan hangisiyle kullanılması yanl  ==>  Aksine bir durum yoksa, ışıklı trafik işaret cihazında kırmızı ış
UPDATE public.exam_questions SET question_id = '7f9591fe-702e-4201-b8e4-2412f71b9df1'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = '7c90596a-c2f5-4379-b546-321d89f6135e'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #20 | ilkyardim] Atardamar kanamasının özelliği aşağıdakilerden hangisidir?  ==>  Yetişkinde uygulanan kalp masajı uygulama bölgesi ve bası derinli
UPDATE public.exam_questions SET question_id = '18218c22-bec4-4e52-bc98-80718d9eaf87'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = 'e460e25f-34e2-47f9-b959-d6626509e95c'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #23 | ilkyardim] Rentek manevrası hangi amaçla uygulanır?  ==>  Baş yaralanması sebebiyle bayılan ve daha sonra kendine gelen yar
UPDATE public.exam_questions SET question_id = '99877676-e5a4-4933-9cc8-eaa4ddd23e99'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = '530b7676-db22-45ca-ae76-fa36e043fde6'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #41 | adap] Ailesiyle yolculuk yapan bir sürücünün hız sınırlarını aşması, tr  ==>  Aşağıdakilerden hangisinin trafikte öfke duygusuna kapılan sürücü
UPDATE public.exam_questions SET question_id = '5333b127-8b33-4323-9e58-d0bb0040ef0d'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = 'd251e207-0171-4d21-8de7-5caeba5ac89b'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #43 | trafik] Aşağıdakilerden hangisi geçiş üstünlüğüne sahip araçlardan biridi  ==>  Aşağıdakilerden hangisinin kara yollarında geceleyin seyrederken 
UPDATE public.exam_questions SET question_id = 'd0532ac7-9451-4143-b1a4-0bc534b0936b'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = 'ce5f62e4-6e6b-4cb6-80a8-8a0932b60a87'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #44 | adap] Öfke yönetiminin amacı aşağıdakilerden hangisidir?  ==>  Trafik ortamında bazen hak kendinizden yana iken bile bu hakkınız
UPDATE public.exam_questions SET question_id = 'd05ba21f-9a7f-4514-bb13-fcc6eb7077a1'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = '9cf13911-d92f-4d08-8807-f0f0524f8d27'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #46 | motor] Virajlarda çekici tekerleklerin farklı hızlarda dönmesini sağlaya  ==>  Motorlar soğutma sistemlerine göre nasıl sınıflandırılır?
UPDATE public.exam_questions SET question_id = 'aff476c6-cd5e-411a-a939-096ebb83759b'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = 'd9be62f8-4726-49e4-89e2-541970ad0b62'::uuid;
-- [Gerçek Sınav Simülasyonu 2 #49 | trafik] Alkol alan sürücüde aşağıdakilerden hangisinin görülmesi beklenir  ==>  Arkasındaki aracın geçme uyarısını alan araç sürücüsünün aşağıdak
UPDATE public.exam_questions SET question_id = 'fbe83a44-15ed-4133-a301-7e9d0bcc28aa'::uuid WHERE exam_id = '0d01a3ed-0fc6-49c5-afa0-932aefa4e626'::uuid AND question_id = '1fb5b4bc-528f-484b-96f6-6d0d972511ff'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #12 | trafik] Aşağıdakilerden hangisi park etmenin yasak olduğu yerlerden biri   ==>  Araçlarda emniyet kemeri kullanımının zorunlu olması ile aşağıdak
UPDATE public.exam_questions SET question_id = '16e857e5-efc8-4523-8ef1-acc0df590992'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = 'c5aa595c-e43a-42ab-83db-1b412964bb9a'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #18 | trafik] Aşağıdakilerden hangisi çevreyi korumaya yönelik doğru sürücü dav  ==>  Aşağıdakilerden hangisinin yapılması, karayollarında motorlu taşı
UPDATE public.exam_questions SET question_id = '19b1323b-2aae-473b-bf25-1ac95d2cda44'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = '8f24d00f-560d-4b84-8897-4d83add3e945'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #19 | trafik] Kontrolsüz demir yolu geçidine yaklaşan sürücü nasıl davranmalıdı  ==>  Konvoy hâlinde yavaş seyreden araçların arasındaki mesafe ne kada
UPDATE public.exam_questions SET question_id = '25ccc5bf-c939-4172-bc77-70e9e228e889'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = '26965806-5088-4e7d-a8bd-31ecf4b83a2c'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #22 | trafik] Araç kornasının aşağıdaki amaçlardan hangisiyle kullanılması yanl  ==>  Aşağıdakilerden hangisi, bir kaza anında sürücü ve yolcuları araç
UPDATE public.exam_questions SET question_id = '2df88cdf-93c5-4ca3-b206-4f6c47e5cba4'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = '2ff6815b-a3f7-43d7-89b0-c7e3b3038566'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #33 | ilkyardim] Başına darbe almış, bilinci kapalı ve kulağından kan gelen kazaze  ==>  Başından yaralanan kazazedeye aşağıdakilerden hangisi uygulanır?
UPDATE public.exam_questions SET question_id = 'cc606e88-9b17-4dd0-800f-29ded6ee5511'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = '0cbbf313-957f-4147-90ec-a948ce641e86'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #34 | ilkyardim] Delici göğüs yaralanması olan bilinci açık kazazedeye hangi pozis  ==>  İlk yardımcı olarak bulunduğunuz bir kaza yerinde, kazazedelerden
UPDATE public.exam_questions SET question_id = 'ce4f1afd-beb5-4a72-a40b-d0dc51048843'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = 'eca4f547-675f-4fc0-a6f1-87347acb26b3'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #37 | motor] Marş motorunun temel görevi aşağıdakilerden hangisidir?  ==>  Aşağıdakilerden hangisi yakıt tüketiminin artmasında araçtan kayn
UPDATE public.exam_questions SET question_id = 'b710060f-8ddd-44ee-a19d-1d77ecef01d1'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = '13179356-9382-4c6c-8bd1-563283911174'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #38 | motor] Motor yağ seviyesini kontrol etmek için kullanılan parça hangisid  ==>  Benzinli motorlarda emme zamanında silindirlere hangisi alınır?
UPDATE public.exam_questions SET question_id = 'd2a911d2-7d0a-4558-af7e-8e86612af895'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = 'a0ca8df1-63cc-41ea-8afa-00d6d3d05d4e'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #39 | motor] Dizel motorlu araçlarda marşa basmadan önce hangi ikaz ışığının s  ==>  Araç hareket hâlindeyken, kontak kapatılmamalı veya kontak anahta
UPDATE public.exam_questions SET question_id = 'e6cad42f-9cb8-4ec8-b957-021263bb56f1'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = '366a2418-0a55-4724-a923-d06d3b3d50d3'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #40 | motor] Lastik hava basıncının normalden düşük olması aşağıdakilerden han  ==>  Yağ eksilten bir araçta periyodik yağ değişimi yapmak yerine süre
UPDATE public.exam_questions SET question_id = '1b3f6676-129c-4be2-9564-8431cf634cfb'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = 'ea3715d3-d159-4c06-a119-f11000b422d5'::uuid;
-- [Gerçek Sınav Simülasyonu 3 #48 | adap] Trafikte öfke yönetiminin amacı aşağıdakilerden hangisidir?  ==>  Sürücü, trafik içinde yapacağı bir kural ihlalinde kendisinin ya 
UPDATE public.exam_questions SET question_id = 'df27201e-49f0-4011-bf37-b3cee7ff0370'::uuid WHERE exam_id = '98383031-fa23-4b05-8651-e5d25c923169'::uuid AND question_id = 'ca6f5426-3408-4eca-a834-ed7a875b106d'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #06 | trafik] Aralıklı yanıp sönen kırmızı ışıkta sürücünün yapması gereken dav  ==>  Aşağıdaki hâllerin hangisinde sürücü araç kullanmaktan men edilir
UPDATE public.exam_questions SET question_id = '41cf86bf-79d2-4b59-b124-9a29a603ffd7'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '4b6311f8-1278-479c-ba7a-b75c38b4329b'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #11 | trafik] Yolculuk sırasında emniyet kemeri kullanmanın temel amacı nedir?  ==>  Aşağıdaki durumların hangisinde, Karayolları Trafik Yönetmeliği'n
UPDATE public.exam_questions SET question_id = '5780ed54-7b57-4bfa-b47e-7d8e777c2f38'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '8542a560-701f-46b3-b510-fb46e7ec2174'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #16 | trafik] Kaza veya arıza hâlinde diğer sürücüleri uyarmak için aracın önün  ==>  Aşağıdakilerden hangisi araç sahiplik belgesidir?
UPDATE public.exam_questions SET question_id = '58999e9e-e161-4c03-a9f4-1a636efed548'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = 'dfb7e168-79ad-4faa-99c1-0a731e694aa2'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #18 | trafik] Geçilmekte olan araç sürücüsü aşağıdakilerden hangisini yapmalıdı  ==>  Boşaltıldığı ortamda çevre kirliliği meyda­na getirecek maddelere
UPDATE public.exam_questions SET question_id = '591fb5b1-f61c-4a02-a2e1-ef2521d5db4d'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '4cd10a8a-6fe4-48df-99e7-bded9a660240'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #20 | trafik] Çevre kirliliğini azaltmak isteyen sürücü aşağıdakilerden hangisi  ==>  Aşağıdakilerden hangisi çevre kirliliğini önleme açısından olumlu
UPDATE public.exam_questions SET question_id = '5a127ff2-8b3b-4d01-b41e-5219799fc2f6'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '6a7b59b5-0d1a-4c02-a211-0c77d48f1330'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #28 | ilkyardim] Atardamar kanamasının ayırt edici özelliği aşağıdakilerden hangis  ==>  Boyun, sırt ve bel omurları kırıklarında, yaralı uygun şekilde te
UPDATE public.exam_questions SET question_id = 'e1b98fb1-d27c-4b64-ba46-3273285bd9ec'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = 'ff33b58e-68f5-44e0-abb9-d6c561009ae3'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #29 | ilkyardim] Burkulmalarda ilk yardım olarak aşağıdakilerden hangisi uygulanır  ==>  Aşağıdakilerden hangisi, kazazedeye şok pozisyonu verilirken izle
UPDATE public.exam_questions SET question_id = 'ebb0d6d5-ad53-41a2-ba4d-254b54fff3e9'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '9bcf82fe-34d5-491c-b9d6-6f876178c610'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #33 | ilkyardim] Delici göğüs yaralanması olan bilinci açık kazazedeye hangi pozis  ==>  Kazazedelerde görülen kırık ve ezilmeler hangi sistemi ilgilendir
UPDATE public.exam_questions SET question_id = 'ed34adb0-9dbe-4541-901c-15575a2e15fb'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = 'd427614d-7d04-4f9f-892a-67bc9ae31b2c'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #35 | ilkyardim] Şekildeki ilk yardım uygulaması aşağıdakilerden hangisidir?  ==>  Donma vakalarında ilk yardım uygulaması olarak kazazedeye aşağıda
UPDATE public.exam_questions SET question_id = 'fd1630cd-5d6f-47d7-b918-c053e7fc83b4'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = 'ece0208e-c1cf-4704-9b86-a06e3722c16d'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #39 | motor] Dizel motorlu araçlarda marşa basmadan önce hangi ikaz ışığının s  ==>  Motorlu araçlarda motorun yağ seviyesini kontrol etmeye yarayan v
UPDATE public.exam_questions SET question_id = '4c1729af-5153-4c10-bfdb-92fc46d2f49b'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '6a66978b-5ddc-4528-9618-dbf7331694e0'::uuid;
-- [Gerçek Sınav Simülasyonu 4 #48 | adap] Trafikte öfke yönetiminin amacı aşağıdakilerden hangisidir?  ==>  Geçme yapan araca, geçilmekte olan araç sürücüsünün yavaşlayıp ko
UPDATE public.exam_questions SET question_id = '47bfd26e-d1f9-41f5-a0ef-05217723fc0a'::uuid WHERE exam_id = '8c3c7bd4-749d-4770-ac7b-a07aef3f688c'::uuid AND question_id = '02d420d2-43ed-43ae-b1b2-4f734be35aef'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #08 | ilkyardim] Bilinci kapalı fakat solunumu olan kazazedeye hangi pozisyon veri  ==>  Aşağıdakilerden hangisi Bak-Dinle-Hisset yöntemi ile kazazede üze
UPDATE public.exam_questions SET question_id = '11cfc57c-23e3-4cb1-a258-a0fd8fa20a26'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '0f302548-0184-4e1a-acae-7a7b6653be28'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #09 | trafik] Aşağıdakilerden hangisi öndeki aracı geçmenin yasak olduğu yerler  ==>  Aşağıdakilerden hangisi sürücüye ait trafik kazası sebebidir?
UPDATE public.exam_questions SET question_id = '9c0a913e-d8c9-4ba4-a81e-de097aa71bc4'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = 'd12ff068-03b4-4b92-9d5b-201755ab2600'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #12 | adap] Aşağıdakilerden hangisi trafikte empati kuran sürücünün davranışı  ==>  Aracını park ettikten sonra durduğu yerin diğer yol kullanıcıları
UPDATE public.exam_questions SET question_id = '4f57f829-5041-4d4d-a4fd-49a20f65eed9'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '2d8d74e2-cb86-40e1-9c2f-9e534db118fa'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #13 | motor] Aracın yağ seviyesinin kontrol edilmesinde kullanılan parça aşağı  ==>  Motordan gelen sıcak suyu, bünyesinde bulunan çok ince hava temas
UPDATE public.exam_questions SET question_id = '7b76d86d-ab65-41f8-aa33-16b13835ed05'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '0e3f7a5f-9498-470c-9a92-c0cc1e9f1d0c'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #16 | trafik] Araç kornasının aşağıdaki amaçlardan hangisiyle kullanılması yanl  ==>  Ülkemizde, her yıl yaklaşık olarak beş bin kişinin hayatını kaybe
UPDATE public.exam_questions SET question_id = 'b1ae05d1-fb49-437f-a491-2a03de170173'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '66bc2994-01cc-4df8-a034-790ed7af9e7c'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #17 | ilkyardim] Atardamar kanamasının ayırt edici özelliği aşağıdakilerden hangis  ==>  Aşağıdakilerden hangisi vücudun tamamında faaliyet gösterir?
UPDATE public.exam_questions SET question_id = '1603cdee-3edd-41d8-a232-d878c2b8af0a'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '0bfddfe8-43b5-49a2-8e72-07aa42fa1b36'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #19 | motor] Lastik hava basıncının düşük olması aşağıdakilerden hangisine ned  ==>  Yakıt içerisinde toz, su veya pislik varsa motor nasıl çalışır?
UPDATE public.exam_questions SET question_id = '8b14adf8-3a2e-4fa8-bab8-874dbcc91c86'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '2eaeea8f-dc1b-4852-bdb6-cb3f03f1d5f3'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #20 | adap] Sürücünün hız sınırlarını aşarak araçtaki yolcuların can güvenliğ  ==>  Sürücünün trafik ortamında yaptığı davranışlardan hangisi, diğer 
UPDATE public.exam_questions SET question_id = '785fbc07-8502-428d-a949-12d53f88e1fb'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = 'baacf6bb-fc68-4958-ba59-91c0e3efd844'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #27 | motor] Dizel motorlu araçlarda marşa basmadan önce hangi ikaz ışığının s  ==>  Aşağıdakilerden hangisi yakıt sarfiyatını artırır?
UPDATE public.exam_questions SET question_id = 'ab4237ef-5688-4253-af72-74c9742dc339'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = 'f7c22ff0-caba-45fa-930f-3becc39dd1c0'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #28 | adap] Aşağıdakilerden hangisi trafikte öfke yönetiminin amaçlarındandır  ==>  Ailesi ile birlikte yolculuk yapan bir sürücü, aracını hız limitl
UPDATE public.exam_questions SET question_id = 'ad2a67d9-e7f4-4f83-9142-40925412b5c3'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '9ebc4ee0-45a4-42e4-8a81-3fdd93365747'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #30 | trafik] Geçilmekte olan araç sürücüsü aşağıdakilerden hangisini yapmalıdı  ==>  Alkollü içki içen bir sürücüde aşağıdaki durumlardan hangisi görü
UPDATE public.exam_questions SET question_id = 'e3eb6f0c-2851-4718-a1af-f87939158432'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '84a43c65-4dc1-4ece-b492-943550e9e184'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #32 | motor] Kirli yakıt kullanılan araçta aşağıdaki durumlardan hangisi görül  ==>  I- LPG II- Benzin III- Motorin İçten yanmalı motorlarda yukarıdak
UPDATE public.exam_questions SET question_id = '6533dcfa-52b4-4e5f-be14-01c03b97ecbf'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '4c5f9a4c-5e0b-4fff-9af2-69506944c2cc'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #39 | trafik] Kontrolsüz demir yolu geçidine yaklaşan sürücü nasıl davranmalıdı  ==>  Geceleyin otoyolda seyir hâlindeyken öndeki araç sürücüsünü rahat
UPDATE public.exam_questions SET question_id = 'f240f051-42c4-41df-adff-b9505d4e9a86'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = 'aaa0a76f-8a20-4185-a967-fe0619212f65'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #44 | trafik] Görüşün yetersiz olduğu tünele giren sürücü aşağıdakilerden hangi  ==>  Kara yollarındaki trafik levhalarına zarar veren sorumluya ne yap
UPDATE public.exam_questions SET question_id = '0d2a2769-1448-45ae-b366-944461fa728c'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '115fb10e-163a-4585-8749-be65ccfdf322'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #45 | ilkyardim] Başına darbe almış, bilinci kapalı ve kulağından kan gelen kazaze  ==>  Kazazedenin ağız bölgesine bir cam parçası ya da ayna yaklaştırar
UPDATE public.exam_questions SET question_id = '1cef2893-f263-4531-9ad6-ee9d71fd7415'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = 'a2e2a821-6c8f-44e1-b484-1a30cd05c967'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #46 | motor] Araçtan yanık kablo kokusu gelirse sürücünün ilk doğru davranışı   ==>  • Buji • Piston • Silindir kapağı  Verilen parçalar aşağıdakilerd
UPDATE public.exam_questions SET question_id = '8e68c19e-6612-4fda-a284-6259147d7ffe'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = 'abe1c129-eca3-45ef-aeea-45496ce75a00'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #47 | trafik] Yaya geçidine yaklaşan sürücü aşağıdakilerden hangisini yapmalıdı  ==>  Son ihlalin gerçekleştiği tarihten itibaren geriye doğru 5 yıl iç
UPDATE public.exam_questions SET question_id = '38629df3-791b-4100-a92a-e60a44d0f16b'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '41327625-65a1-4aa3-ab2a-e13972a765cc'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #48 | trafik] Aşağıdakilerden hangisi park etmenin yasak olduğu yerlerden birid  ==>  I. Yüklerin üzerine yolcu bindirilmesi II. Kasanın yan ve arka ka
UPDATE public.exam_questions SET question_id = '3f112a1e-6441-4627-ac2c-f1415f875d24'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '4575c2ff-2373-4475-8083-9bd98dbf5e1e'::uuid;
-- [Gerçek Sınav Simülasyonu 5 #50 | trafik] Bölünmüş yollarda en sol şerit aşağıdaki amaçlardan hangisi için   ==>  Gündüzleri çekilen ve çeken araç arasındaki bağlantının uzunluğu 
UPDATE public.exam_questions SET question_id = '55051c04-864c-4fcc-b9a0-88d5c6152ade'::uuid WHERE exam_id = '1d99c5eb-654d-48fb-853b-a1e74b2c2622'::uuid AND question_id = '02146ef9-0936-44ea-a645-34a1a203c9f8'::uuid;
-- [Gerçek Sınav Simülasyonu 6 #09 | trafik] Aşağıdakilerden hangisi park etmenin yasak olduğu yerlerden birid  ==>  Karayolları Trafik Kanunu'na göre aşağıdaki bakanlıklardan hangis
UPDATE public.exam_questions SET question_id = '5afa8e39-88b5-4be2-b72c-2f9c2f447def'::uuid WHERE exam_id = '41ee4a07-c458-4fa2-baa2-1772faf68363'::uuid AND question_id = '7e8d5391-2855-48cf-9dca-75e652044d5c'::uuid;
-- [Gerçek Sınav Simülasyonu 6 #10 | trafik] Geçiş üstünlüğüne sahip görev hâlindeki itfaiye aracı yaklaşırken  ==>  Sürücü belgesinin geri alınma süresi içinde araç kullandığı tespi
UPDATE public.exam_questions SET question_id = 'b158c964-9ed0-42af-be60-c00a07619039'::uuid WHERE exam_id = '41ee4a07-c458-4fa2-baa2-1772faf68363'::uuid AND question_id = 'f6ec0702-03b6-46f0-82a0-629ed6e4386b'::uuid;
-- [Gerçek Sınav Simülasyonu 6 #33 | ilkyardim] Sara krizi geçiren kişiye aşağıdakilerden hangisinin yapılması ya  ==>  Kaza yerinden, tıbbi yardım istenirken aşağıdakilerden hangisinin
UPDATE public.exam_questions SET question_id = '22b8734c-9494-418d-ac55-0c82c1056619'::uuid WHERE exam_id = '41ee4a07-c458-4fa2-baa2-1772faf68363'::uuid AND question_id = 'da4532d4-339b-4bc8-b2ef-7f067d701796'::uuid;
-- [Gerçek Sınav Simülasyonu 6 #45 | adap] Trafikte empati kuran sürücünün davranışı aşağıdakilerden hangisi  ==>  Sürücüler, beden dilini ve konuşma üslubunu da dikkate alarak tra
UPDATE public.exam_questions SET question_id = 'ba49adaf-09be-4198-9e36-012adec3a79d'::uuid WHERE exam_id = '41ee4a07-c458-4fa2-baa2-1772faf68363'::uuid AND question_id = '8ebf686a-3e39-4320-8917-7d950660c7e4'::uuid;
-- [Gerçek Sınav Simülasyonu 7 #12 | trafik] Görüşün kısıtlı olduğu sisli yolda sürücünün en doğru davranışı h  ==>  Aşağıda verilen taşıtların hangisinde, sürücülerin koruma başlığı
UPDATE public.exam_questions SET question_id = 'ce4e5f86-4999-458a-88ae-1b5234e12e3a'::uuid WHERE exam_id = '2f7b0226-8fef-45cf-b97d-5781cb7f4003'::uuid AND question_id = 'a0b600b7-351d-4553-9a76-2b1f32b5790a'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #06 | trafik] Trafik görevlisinin verdiği işaretle trafik ışığı çelişirse sürüc  ==>  Kara yollarında seyreden araçların yüklenmesine ilişkin usullere 
UPDATE public.exam_questions SET question_id = 'd3c03acf-8077-487b-b50f-ac98dfae7bf7'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = '68a76b06-76c8-4d78-8096-665aeb405492'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #21 | trafik] I- Hız sınırlarına uymak II- Yol çizgilerini dikkate almak III- T  ==>  Aralıklı olarak yanıp sönen sarı ışıkta sürücü ne yapmalıdır?
UPDATE public.exam_questions SET question_id = 'd45f6821-476f-4aa4-b425-d4c7a640bd92'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = 'dd20dbe0-7f8c-403d-b6c1-86bd36954804'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #27 | ilkyardim] Aşağıdakilerden hangisi şok belirtilerinden biridir?  ==>  Bak-Dinle-Hisset yönteminde "Bak" ne anlama gelir?
UPDATE public.exam_questions SET question_id = '33ddb0c0-b026-4040-a770-0e04129e3cef'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = '67a349c3-f7c3-465d-83e4-d9d8270c5575'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #34 | ilkyardim] Yanıkta kabarcıkların patlatılmaması neden önemlidir?  ==>  Bilinci kapalı, solunumu ve dolaşımı olmayan kazazedenin omuriliğ
UPDATE public.exam_questions SET question_id = '44cdce34-1df2-40fa-a242-1937f2dcf732'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = 'df87f6ea-ca71-4e37-965b-8c2c811090c8'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #37 | motor] Motor yağının temel görevi aşağıdakilerden hangisidir?  ==>  Aşağıdakilerden hangisi, aracı kullanmaya başlamadan önce yapılma
UPDATE public.exam_questions SET question_id = '48acafaa-e629-4e79-b5f2-d70ce280408c'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = '57086ef8-c21d-4fd2-bff4-17dc85ef14f1'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #40 | motor] Alternatörün görevi aşağıdakilerden hangisidir?  ==>  Aşağıdaki durumların hangisinde aracın kurallara uygun olarak dur
UPDATE public.exam_questions SET question_id = '6d9019dc-58d4-4de6-9c47-a24acbf70ba3'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = '804c0a33-59ce-4a19-b0e5-d7630fb54c07'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #43 | motor] Dizel motorlu araçlarda marşa basmadan önce hangi ikaz ışığının s  ==>  Aşağıdakilerden hangisi araçlarda kirli yakıt kullanılmasının bir
UPDATE public.exam_questions SET question_id = '7c2ea2ea-edc2-4cb4-a970-45a8610af691'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = '3bc1b0e1-2fea-4136-8006-fb9a6bd8a630'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #45 | adap] Trafikte 'haklı olmak' ile 'güvenli davranmak' arasında tercih ya  ==>  Hangi özelliğe sahip olmayan sürücünün sabırsız, öfkeli, yorgun, 
UPDATE public.exam_questions SET question_id = '56270d9f-4c8e-4156-9222-76938991db0a'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = 'd21fb87d-6feb-4258-ae58-db7eb34527c4'::uuid;
-- [Gerçek Sınav Simülasyonu 8 #49 | adap] Yorgunluk hisseden sürücünün en doğru davranışı hangisidir?  ==>  Kendinden çok başkalarını düşünen, başkalarının iyiliği için feda
UPDATE public.exam_questions SET question_id = '0ae11d83-f5ca-450b-95fa-dc4d86c01108'::uuid WHERE exam_id = '13865e7a-2a18-4aa2-a977-2bc6a64e55de'::uuid AND question_id = '4674efac-a474-4a78-b6e1-1d04d7f7a68e'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #09 | trafik] Aşağıdakilerden hangisi park etmenin yasak olduğu yerlerden biri   ==>  Kaza yapan aracın ön ve arkasına, diğer araç sürücülerini yavaşla
UPDATE public.exam_questions SET question_id = 'e84c7328-51c6-4744-978b-928c15b9ee2e'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = 'a2362e41-e196-42e4-9402-992fa6e9fa7f'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #15 | trafik] Aşağıdakilerden hangisi çevreye duyarlı sürüş davranışıdır?  ==>  Araç kornalarının kullanımı ile ilgili aşağıdakilerden hangisi ya
UPDATE public.exam_questions SET question_id = 'e913e837-ddea-47e8-b400-adbb192a7614'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = '55ff32c6-5b2e-40c7-b341-25c56e991520'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #30 | ilkyardim] Aşağıdakilerden hangisi şok belirtileri arasında sayılabilir?  ==>  Solunum yolu tıkanıklığı yaşayan dört kazazedeye ait belirtiler a
UPDATE public.exam_questions SET question_id = '4a91d703-d700-43bd-8888-3563ed191873'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = 'e96f7b71-6b96-4b24-9445-4c53ff06bd9b'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #31 | ilkyardim] Tam solunum yolu tıkanması olan bilinçli yetişkinde ilk yardım uy  ==>  Aşağıdakilerden hangisinin kaza anında kırılması hâlinde, akciğer
UPDATE public.exam_questions SET question_id = '616e54a3-fda9-4f73-953b-3d56a28daf39'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = '7d12a385-e159-4d06-a398-761d889cb784'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #33 | ilkyardim] Omurga yaralanması şüphesi olan kazazedede en doğru yaklaşım hang  ==>  Aşağıdakilerden hangisi atardamar kanamalarının özelliklerindendi
UPDATE public.exam_questions SET question_id = 'b1b6780b-33e1-45c8-bbff-f119ff5f63c8'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = '72d66884-4f77-44c9-9628-3930e3fcdbce'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #41 | motor] Fren pedalının normalden daha yumuşak hissedilmesi neye işaret ed  ==>  Aşağıdakilerden hangisinin her periyodik bakımda değiştirilmesi g
UPDATE public.exam_questions SET question_id = '8006551a-ab97-4d60-adc0-5aa989a391f7'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = '1a10bf3a-982e-47ce-aeec-9f72323d6f8c'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #45 | adap] Şekildeki durumda trafik adabına uygun davranış hangisidir?  ==>  Alkol en çok beyin hücrelerini etkilemekte ve merkezi sinir siste
UPDATE public.exam_questions SET question_id = '8176635f-5e08-4da0-a92c-b632d502a21f'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = 'c76b57a3-063a-4b0b-97ad-a67efadd99f0'::uuid;
-- [Gerçek Sınav Simülasyonu 9 #47 | adap] Agresif sürücüyle karşılaşan kişinin en doğru davranışı hangisidi  ==>  Aşağıdakilerden hangisi öfke yönetiminin amaçlarındandır?
UPDATE public.exam_questions SET question_id = 'cb5db3fc-59cf-41f6-91b4-5deddeac2d2b'::uuid WHERE exam_id = '8dc298b4-071b-4197-a84e-5d9a5fb22a4e'::uuid AND question_id = '4f3a2799-b2f0-4ae7-9da1-ab7fc2c956bf'::uuid;

-- 2) Deneme sınavına terfi eden özgün havuz sorularını exam_question = true işaretle
UPDATE public.questions SET exam_question = true WHERE id IN (
  '1926f289-8a14-4cc7-81e3-7247bae0bdc7'::uuid,
  '4543c7fc-0671-4fa9-8b39-4569616a8883'::uuid,
  '5de0da4d-add2-41fb-9b07-6a74e9c81095'::uuid,
  '04e5aa98-1972-4af6-9bdc-139c87061c92'::uuid,
  '1fbf0095-280c-47c3-837e-3c3c44ef7139'::uuid,
  '4ed33260-5df5-418a-b8ee-b5eaf23e7dbd'::uuid,
  '56aa399f-9313-4ba3-af5e-e722d85909cf'::uuid,
  '08c26b8f-6eab-4ffb-9bad-c0e9a5a0fe15'::uuid,
  '0815197b-d8a0-41f9-a5ef-d5f23b2dbb29'::uuid,
  '24f7c00e-cf18-4155-95cc-d11ceca8ff8e'::uuid,
  '31a6398f-01a3-4cbb-a56e-9e83024909de'::uuid,
  '3c645f3e-69d8-4910-8383-a12c597e1737'::uuid,
  '57756e30-5bba-422d-96d7-c98a7d9cd954'::uuid,
  '657bbc08-e2c3-4ecb-b96a-2bed730d8249'::uuid,
  '6a221eae-1b08-4851-9c48-1c1660f2fed6'::uuid,
  '8ed055dc-9288-4183-88ed-d4e5aa875cf3'::uuid,
  '9225965d-2cd9-43c0-9b86-c2f6cab83bf8'::uuid,
  '79c97149-c819-42bd-a233-ab8ed82b2bff'::uuid,
  '88fd1eee-3699-484c-b8e9-6a3820e30351'::uuid,
  'a273a9aa-9f45-4b70-9602-f6d2e646ac56'::uuid,
  'd654fffd-422a-4e35-9f1e-d4484536c56c'::uuid,
  '133b8db1-a85f-4a49-a76b-88ecf8ceddff'::uuid,
  '6d39957c-7c0d-451e-9f0b-21558612f5d7'::uuid,
  '75cc2492-e27a-4fb1-ac82-bb96e5b575e4'::uuid,
  'a03c0db9-a50a-48f3-af05-5e37f0584ada'::uuid,
  'b1499666-e2f1-4b35-a7b8-89449b822228'::uuid,
  '09205e4e-909a-4e19-b3de-dc8cd0bb9075'::uuid,
  'a77bd14c-1f47-4aca-884f-992e1bacebe8'::uuid,
  '60429305-5f8f-4174-9ea1-b44dbe9d884e'::uuid,
  '674dd099-04c9-44b7-96d9-73a43773a4c2'::uuid,
  '68aecca4-3960-4bb7-9305-f0d2e9711374'::uuid,
  'ab3a0163-2426-42aa-a0e6-073c1c4b9445'::uuid,
  '1a1fe1fe-68b6-4138-ad7f-c2131a3204ca'::uuid,
  '2196ffb0-41a8-4c86-9e65-8e635770c409'::uuid,
  '6c844409-b28a-4ec6-81f5-ad8a69939619'::uuid,
  '83b58b29-7269-4f98-ab6c-91b11d5871bb'::uuid,
  '9833c0af-d755-4a1b-80b0-ff962d793e17'::uuid,
  'a19fd242-985b-40b2-88fa-01d9dece0e59'::uuid,
  'e4811f20-4397-460e-ab18-2ea2683cf25b'::uuid,
  'ef165fc0-56b9-4a88-a86a-971b0ccdcf34'::uuid,
  '0a1db16e-1c35-4327-942c-67947f6e9416'::uuid,
  '52583e42-401c-4cc3-8c79-69afc6d4b772'::uuid,
  '79dd8e0c-282f-4437-b5aa-e416e01bb5a3'::uuid,
  '87626241-1281-4dae-93d9-7e7c8fb10afd'::uuid,
  '9a28a686-be6e-4cae-a881-dd1ec7ebe294'::uuid,
  'a7d2df5c-5b92-4473-8692-0b9cf9eecd77'::uuid,
  'b798329b-0591-423f-abde-dd4531e35e4a'::uuid,
  'd6a521d7-dde2-443c-826b-c2a515508211'::uuid,
  'e88a42ee-b59c-4262-a6d6-b1403f2557c6'::uuid,
  '17168843-ff18-425c-a989-7bcfd82086e9'::uuid
);
UPDATE public.questions SET exam_question = true WHERE id IN (
  '1ccd2195-3aaf-4b0e-aef3-b8390f63bb24'::uuid,
  '1f09e4c2-05d4-4639-9b53-ce270c4293b6'::uuid,
  '1fb10a9d-258c-4cb1-8492-28b6cecdf05c'::uuid,
  '3645a1f8-8c00-4083-81c7-a5eca8f36d68'::uuid,
  'da62524e-bb4d-4e6a-8143-c4d9e9ab3337'::uuid,
  'f52397ed-794d-43ba-b636-8380288dd768'::uuid,
  'f78efba9-f5ce-453c-8588-1785a95fa8ad'::uuid,
  '17970aaf-c66c-4765-838b-ca55f8241fce'::uuid,
  '18846c30-3073-4529-8cb6-57a3b1a52f30'::uuid,
  '3c69960e-a9d9-408d-bf49-5c6a935a0c3e'::uuid,
  '8427fdff-e9d0-4400-bf75-e244bded9e12'::uuid,
  '91ee5b29-6856-4379-b1dc-f811d6e4667e'::uuid,
  '93c2f64c-5bf5-4da3-bbc9-83ce5d97f5ea'::uuid,
  '9c54f305-7550-4515-a547-34e5d9eb6094'::uuid,
  'b7cec83d-575e-4a21-954d-c98899cde83c'::uuid,
  '09cff252-a236-4bfc-83ef-a4f64c97cc51'::uuid,
  '77943806-af1f-416f-8a50-e1e301387319'::uuid,
  '7b22fa08-a205-4c4a-b6f2-43bdc7c9ce61'::uuid,
  '8a89c56d-0b2b-44eb-9bd0-63b3ec7c342b'::uuid,
  'ddf1aaa2-aece-42f5-bdb5-b5ee0f1bc1c0'::uuid,
  '940b8877-0a20-4bd5-8a93-78d841bed9b2'::uuid,
  '98448cd7-d22f-41ee-bd7f-27f01a56d33d'::uuid,
  '9ab06aca-8695-40ba-bae6-502dbee8a460'::uuid,
  '18a2c746-e088-42d4-9f9c-92fb790fdd67'::uuid,
  '87c3ffb9-90b5-475c-9993-f7a21ec8d164'::uuid,
  '97202819-925b-4af5-ad5f-449701fe058e'::uuid,
  'd9c0de84-8a5e-442a-bec4-d01265d131a3'::uuid,
  '38de5e67-7342-49cc-80ec-08315f8b2508'::uuid,
  '4c6a9763-bb38-4abe-9149-36b51f584290'::uuid,
  '7f9591fe-702e-4201-b8e4-2412f71b9df1'::uuid,
  '18218c22-bec4-4e52-bc98-80718d9eaf87'::uuid,
  '99877676-e5a4-4933-9cc8-eaa4ddd23e99'::uuid,
  '5333b127-8b33-4323-9e58-d0bb0040ef0d'::uuid,
  'd0532ac7-9451-4143-b1a4-0bc534b0936b'::uuid,
  'd05ba21f-9a7f-4514-bb13-fcc6eb7077a1'::uuid,
  'aff476c6-cd5e-411a-a939-096ebb83759b'::uuid,
  'fbe83a44-15ed-4133-a301-7e9d0bcc28aa'::uuid,
  '16e857e5-efc8-4523-8ef1-acc0df590992'::uuid,
  '19b1323b-2aae-473b-bf25-1ac95d2cda44'::uuid,
  '25ccc5bf-c939-4172-bc77-70e9e228e889'::uuid,
  '2df88cdf-93c5-4ca3-b206-4f6c47e5cba4'::uuid,
  'cc606e88-9b17-4dd0-800f-29ded6ee5511'::uuid,
  'ce4f1afd-beb5-4a72-a40b-d0dc51048843'::uuid,
  'b710060f-8ddd-44ee-a19d-1d77ecef01d1'::uuid,
  'd2a911d2-7d0a-4558-af7e-8e86612af895'::uuid,
  'e6cad42f-9cb8-4ec8-b957-021263bb56f1'::uuid,
  '1b3f6676-129c-4be2-9564-8431cf634cfb'::uuid,
  'df27201e-49f0-4011-bf37-b3cee7ff0370'::uuid,
  '41cf86bf-79d2-4b59-b124-9a29a603ffd7'::uuid,
  '5780ed54-7b57-4bfa-b47e-7d8e777c2f38'::uuid
);
UPDATE public.questions SET exam_question = true WHERE id IN (
  '58999e9e-e161-4c03-a9f4-1a636efed548'::uuid,
  '591fb5b1-f61c-4a02-a2e1-ef2521d5db4d'::uuid,
  '5a127ff2-8b3b-4d01-b41e-5219799fc2f6'::uuid,
  'e1b98fb1-d27c-4b64-ba46-3273285bd9ec'::uuid,
  'ebb0d6d5-ad53-41a2-ba4d-254b54fff3e9'::uuid,
  'ed34adb0-9dbe-4541-901c-15575a2e15fb'::uuid,
  'fd1630cd-5d6f-47d7-b918-c053e7fc83b4'::uuid,
  '4c1729af-5153-4c10-bfdb-92fc46d2f49b'::uuid,
  '47bfd26e-d1f9-41f5-a0ef-05217723fc0a'::uuid,
  '11cfc57c-23e3-4cb1-a258-a0fd8fa20a26'::uuid,
  '9c0a913e-d8c9-4ba4-a81e-de097aa71bc4'::uuid,
  '4f57f829-5041-4d4d-a4fd-49a20f65eed9'::uuid,
  '7b76d86d-ab65-41f8-aa33-16b13835ed05'::uuid,
  'b1ae05d1-fb49-437f-a491-2a03de170173'::uuid,
  '1603cdee-3edd-41d8-a232-d878c2b8af0a'::uuid,
  '8b14adf8-3a2e-4fa8-bab8-874dbcc91c86'::uuid,
  '785fbc07-8502-428d-a949-12d53f88e1fb'::uuid,
  'ab4237ef-5688-4253-af72-74c9742dc339'::uuid,
  'ad2a67d9-e7f4-4f83-9142-40925412b5c3'::uuid,
  'e3eb6f0c-2851-4718-a1af-f87939158432'::uuid,
  '6533dcfa-52b4-4e5f-be14-01c03b97ecbf'::uuid,
  'f240f051-42c4-41df-adff-b9505d4e9a86'::uuid,
  '0d2a2769-1448-45ae-b366-944461fa728c'::uuid,
  '1cef2893-f263-4531-9ad6-ee9d71fd7415'::uuid,
  '8e68c19e-6612-4fda-a284-6259147d7ffe'::uuid,
  '38629df3-791b-4100-a92a-e60a44d0f16b'::uuid,
  '3f112a1e-6441-4627-ac2c-f1415f875d24'::uuid,
  '55051c04-864c-4fcc-b9a0-88d5c6152ade'::uuid,
  '5afa8e39-88b5-4be2-b72c-2f9c2f447def'::uuid,
  'b158c964-9ed0-42af-be60-c00a07619039'::uuid,
  '22b8734c-9494-418d-ac55-0c82c1056619'::uuid,
  'ba49adaf-09be-4198-9e36-012adec3a79d'::uuid,
  'ce4e5f86-4999-458a-88ae-1b5234e12e3a'::uuid,
  'd3c03acf-8077-487b-b50f-ac98dfae7bf7'::uuid,
  'd45f6821-476f-4aa4-b425-d4c7a640bd92'::uuid,
  '33ddb0c0-b026-4040-a770-0e04129e3cef'::uuid,
  '44cdce34-1df2-40fa-a242-1937f2dcf732'::uuid,
  '48acafaa-e629-4e79-b5f2-d70ce280408c'::uuid,
  '6d9019dc-58d4-4de6-9c47-a24acbf70ba3'::uuid,
  '7c2ea2ea-edc2-4cb4-a970-45a8610af691'::uuid,
  '56270d9f-4c8e-4156-9222-76938991db0a'::uuid,
  '0ae11d83-f5ca-450b-95fa-dc4d86c01108'::uuid,
  'e84c7328-51c6-4744-978b-928c15b9ee2e'::uuid,
  'e913e837-ddea-47e8-b400-adbb192a7614'::uuid,
  '4a91d703-d700-43bd-8888-3563ed191873'::uuid,
  '616e54a3-fda9-4f73-953b-3d56a28daf39'::uuid,
  'b1b6780b-33e1-45c8-bbff-f119ff5f63c8'::uuid,
  '8006551a-ab97-4d60-adc0-5aa989a391f7'::uuid,
  '8176635f-5e08-4da0-a92c-b632d502a21f'::uuid,
  'cb5db3fc-59cf-41f6-91b4-5deddeac2d2b'::uuid
);

-- 3) Artık hiçbir deneme sınavında kullanılmayan eski kopya soruları pasife al
UPDATE public.questions SET is_active = false, exam_question = false WHERE id IN (
  'fa02a525-876b-4c1a-b2ae-2def6286ab5c'::uuid,
  '50107af5-7fa7-4403-b7ad-cde6e4b228e5'::uuid,
  '7ce0c7f8-d698-4c75-92f2-34fa6043eb55'::uuid,
  'c219f85e-6134-4a69-846b-504dc9ece604'::uuid,
  '51645af7-aef6-42ab-bea2-8b53a103f5e9'::uuid,
  '44a758f5-0516-4edb-91fc-afecbf5ed411'::uuid,
  '1f510a4f-c1b5-464e-aeac-f523c96416a7'::uuid,
  '0c0f72ed-edb7-4032-abfb-123651895121'::uuid,
  '8fb0e36a-c97d-46af-b11e-73cfa3943d97'::uuid,
  '816c6b56-13ef-4c0c-85b2-9cc704e511a1'::uuid,
  '3adfcf54-90df-4dd3-8486-12a240e685fc'::uuid,
  '59d818f0-0740-4137-b175-3e4936118435'::uuid,
  '245028b2-b08e-401a-ae11-e1beeaed86cc'::uuid,
  'a153cd52-da2d-43b0-b91f-f3667000dfc2'::uuid,
  'bd6accc2-772b-4047-b8d9-2f7772053862'::uuid,
  'd4fb808c-4011-4ed8-857b-5cb1bb4cd3a3'::uuid,
  '71ccb094-3c6a-45e6-8c99-42e10cf182da'::uuid,
  'e36e3a67-2c38-4947-9fae-cdf189013411'::uuid,
  'b0dabc56-a772-4aee-8d84-ddd621473a07'::uuid,
  '7399ac07-acba-4a4b-8975-fb3eb39eaa42'::uuid,
  '0bc496d0-654b-4e31-b7db-cca427cdea07'::uuid,
  'ba377ba3-7444-481e-9036-a129c640d7a2'::uuid,
  'de3d3ba9-a32a-4349-999a-af7a2d5ec564'::uuid,
  'a930c5b7-f5ae-4d20-a4ea-625dc98b5014'::uuid,
  'cfe5b7ad-e925-4b77-8602-36b21488d027'::uuid,
  '5a01a0a2-783f-48c3-9e1c-196e65acce25'::uuid,
  '16d24cea-d3f3-4b31-8605-ca350ab056b4'::uuid,
  '97a045c0-b34a-498e-a1b7-5c90e3de21a6'::uuid,
  'b4017c17-cc43-4c3a-9524-6e19c61047a4'::uuid,
  '8a767b3a-e3cd-43c0-8b3f-239ec6fd8ba1'::uuid,
  '6147389e-efb1-4bb8-86a4-942a1e538067'::uuid,
  'e6301934-84f8-47cb-a03b-b140fdc35273'::uuid,
  '5c1336b8-ea84-4ebb-914f-aebc66e29ea2'::uuid,
  'b1acc50c-cbb1-4049-83a7-b1c280a8f1ea'::uuid,
  'dc0acc7a-b49e-4ede-a3f0-e321efa7ffd0'::uuid,
  '900d3f2e-ef7d-4d92-a010-bcd378d00c34'::uuid,
  '04501ddd-fbe1-4dbb-a929-10b6ddc9da16'::uuid,
  'c8431df7-ccc6-4be0-b5b1-24f5afbbeaf9'::uuid,
  'e9d58d87-6f05-4ae0-a3db-7e69d285e00f'::uuid,
  '0bd43fb0-9658-47bb-85b7-05b565e84922'::uuid,
  'db345a28-a4d2-4b78-936b-c9e452e0ecd2'::uuid,
  '2ea87e28-7560-4c89-80bc-5e9cc8eb1011'::uuid,
  '5b26725a-c0b5-4225-8a6b-dededdcb480a'::uuid,
  '442c22a8-292f-4c6e-b22e-7ac0daa467f3'::uuid,
  'a4547d4c-fcff-481f-9950-f722a2e84a25'::uuid,
  '83c52885-122f-4136-8961-df98f49d317b'::uuid,
  'e919a416-3252-43b5-8a46-5f8cb71c9905'::uuid,
  '38ad9df6-7c9e-4476-ae9e-87aa30ddb0a0'::uuid,
  '8a67ab44-215d-4246-85db-0b6672acad6c'::uuid,
  'cbdb2126-2364-463d-894a-607be2cce3c0'::uuid
);
UPDATE public.questions SET is_active = false, exam_question = false WHERE id IN (
  '45b48bfd-b5c2-4a1b-b4d6-5fbe0a04a529'::uuid,
  '63f260f6-c035-40e4-9b98-6cdee26fea96'::uuid,
  'e052745d-49ec-4817-9084-fb8207a268aa'::uuid,
  'c0a36081-4470-4323-a804-6254ff97521e'::uuid,
  '6f07b7f4-a34c-42da-bef4-ef82b19b8928'::uuid,
  'bc6b3770-2d7c-41fb-b670-94a1fe06b841'::uuid,
  '6acd9930-ba9b-401d-8e91-0c21b5a7ff5e'::uuid,
  '559d5264-2207-40c1-ba7a-a7ac9049e496'::uuid,
  '5c40f9d0-7a99-489a-bbd6-f1ea21547088'::uuid,
  'ec1099c3-1c14-48d2-a791-7eb847a0482b'::uuid,
  'ec2fad46-fa85-40bf-bc14-24f58d0ff4c7'::uuid,
  '4eb33d02-68cb-473d-893a-ff092c5af4d0'::uuid,
  'b488d5ee-d161-4802-9624-fbb2f565a32e'::uuid,
  '6c1ac2b8-53a8-4d71-94fb-52ccbbad52ad'::uuid,
  '38375cb9-7158-477f-a1f4-a368c96f7c60'::uuid,
  'a9bf3581-6e21-4f97-9ed6-2522cf39368b'::uuid,
  '548b6c8e-f96d-4fe5-a9ee-22afef9d89ec'::uuid,
  '98a1621f-4049-4bad-add6-c13e75920a05'::uuid,
  '850e8d93-8e44-43d8-8f9a-42ca85818a40'::uuid,
  'd4c01b06-ef91-41e3-85b6-3be1deb07ffc'::uuid,
  '05fe4692-d910-47d5-9c7c-f8d70848c49c'::uuid,
  '57918f5d-0a85-4805-9f07-40ed0ad51b80'::uuid,
  '050d82c8-2bf7-45d0-ad07-191e38c4a519'::uuid,
  '948ce5f8-f4ea-44a0-b21e-9b6b59fdf710'::uuid,
  'f21cdd88-6991-42ea-8b9f-38ec3ddae572'::uuid,
  '541b5dd8-ff6f-40a5-87cd-721dd0b3631a'::uuid,
  'decdd73f-6123-4a52-a85c-e03eb8ba8e31'::uuid,
  'aceeab45-f0a7-4feb-8258-1508a7ded279'::uuid,
  '3695154e-6db6-4664-a7e3-4d4fe10a9808'::uuid,
  '7c90596a-c2f5-4379-b546-321d89f6135e'::uuid,
  'e460e25f-34e2-47f9-b959-d6626509e95c'::uuid,
  '530b7676-db22-45ca-ae76-fa36e043fde6'::uuid,
  'd251e207-0171-4d21-8de7-5caeba5ac89b'::uuid,
  'ce5f62e4-6e6b-4cb6-80a8-8a0932b60a87'::uuid,
  '9cf13911-d92f-4d08-8807-f0f0524f8d27'::uuid,
  'd9be62f8-4726-49e4-89e2-541970ad0b62'::uuid,
  '1fb5b4bc-528f-484b-96f6-6d0d972511ff'::uuid,
  'c5aa595c-e43a-42ab-83db-1b412964bb9a'::uuid,
  '8f24d00f-560d-4b84-8897-4d83add3e945'::uuid,
  '26965806-5088-4e7d-a8bd-31ecf4b83a2c'::uuid,
  '2ff6815b-a3f7-43d7-89b0-c7e3b3038566'::uuid,
  '0cbbf313-957f-4147-90ec-a948ce641e86'::uuid,
  'eca4f547-675f-4fc0-a6f1-87347acb26b3'::uuid,
  '13179356-9382-4c6c-8bd1-563283911174'::uuid,
  'a0ca8df1-63cc-41ea-8afa-00d6d3d05d4e'::uuid,
  '366a2418-0a55-4724-a923-d06d3b3d50d3'::uuid,
  'ea3715d3-d159-4c06-a119-f11000b422d5'::uuid,
  'ca6f5426-3408-4eca-a834-ed7a875b106d'::uuid,
  '4b6311f8-1278-479c-ba7a-b75c38b4329b'::uuid,
  '8542a560-701f-46b3-b510-fb46e7ec2174'::uuid
);
UPDATE public.questions SET is_active = false, exam_question = false WHERE id IN (
  'dfb7e168-79ad-4faa-99c1-0a731e694aa2'::uuid,
  '4cd10a8a-6fe4-48df-99e7-bded9a660240'::uuid,
  '6a7b59b5-0d1a-4c02-a211-0c77d48f1330'::uuid,
  'ff33b58e-68f5-44e0-abb9-d6c561009ae3'::uuid,
  '9bcf82fe-34d5-491c-b9d6-6f876178c610'::uuid,
  'd427614d-7d04-4f9f-892a-67bc9ae31b2c'::uuid,
  'ece0208e-c1cf-4704-9b86-a06e3722c16d'::uuid,
  '6a66978b-5ddc-4528-9618-dbf7331694e0'::uuid,
  '02d420d2-43ed-43ae-b1b2-4f734be35aef'::uuid,
  '0f302548-0184-4e1a-acae-7a7b6653be28'::uuid,
  'd12ff068-03b4-4b92-9d5b-201755ab2600'::uuid,
  '2d8d74e2-cb86-40e1-9c2f-9e534db118fa'::uuid,
  '0e3f7a5f-9498-470c-9a92-c0cc1e9f1d0c'::uuid,
  '66bc2994-01cc-4df8-a034-790ed7af9e7c'::uuid,
  '0bfddfe8-43b5-49a2-8e72-07aa42fa1b36'::uuid,
  '2eaeea8f-dc1b-4852-bdb6-cb3f03f1d5f3'::uuid,
  'baacf6bb-fc68-4958-ba59-91c0e3efd844'::uuid,
  'f7c22ff0-caba-45fa-930f-3becc39dd1c0'::uuid,
  '9ebc4ee0-45a4-42e4-8a81-3fdd93365747'::uuid,
  '84a43c65-4dc1-4ece-b492-943550e9e184'::uuid,
  '4c5f9a4c-5e0b-4fff-9af2-69506944c2cc'::uuid,
  'aaa0a76f-8a20-4185-a967-fe0619212f65'::uuid,
  '115fb10e-163a-4585-8749-be65ccfdf322'::uuid,
  'a2e2a821-6c8f-44e1-b484-1a30cd05c967'::uuid,
  'abe1c129-eca3-45ef-aeea-45496ce75a00'::uuid,
  '41327625-65a1-4aa3-ab2a-e13972a765cc'::uuid,
  '4575c2ff-2373-4475-8083-9bd98dbf5e1e'::uuid,
  '02146ef9-0936-44ea-a645-34a1a203c9f8'::uuid,
  '7e8d5391-2855-48cf-9dca-75e652044d5c'::uuid,
  'f6ec0702-03b6-46f0-82a0-629ed6e4386b'::uuid,
  'da4532d4-339b-4bc8-b2ef-7f067d701796'::uuid,
  '8ebf686a-3e39-4320-8917-7d950660c7e4'::uuid,
  'a0b600b7-351d-4553-9a76-2b1f32b5790a'::uuid,
  '68a76b06-76c8-4d78-8096-665aeb405492'::uuid,
  'dd20dbe0-7f8c-403d-b6c1-86bd36954804'::uuid,
  '67a349c3-f7c3-465d-83e4-d9d8270c5575'::uuid,
  'df87f6ea-ca71-4e37-965b-8c2c811090c8'::uuid,
  '57086ef8-c21d-4fd2-bff4-17dc85ef14f1'::uuid,
  '804c0a33-59ce-4a19-b0e5-d7630fb54c07'::uuid,
  '3bc1b0e1-2fea-4136-8006-fb9a6bd8a630'::uuid,
  'd21fb87d-6feb-4258-ae58-db7eb34527c4'::uuid,
  '4674efac-a474-4a78-b6e1-1d04d7f7a68e'::uuid,
  'a2362e41-e196-42e4-9402-992fa6e9fa7f'::uuid,
  '55ff32c6-5b2e-40c7-b341-25c56e991520'::uuid,
  'e96f7b71-6b96-4b24-9445-4c53ff06bd9b'::uuid,
  '7d12a385-e159-4d06-a398-761d889cb784'::uuid,
  '72d66884-4f77-44c9-9628-3930e3fcdbce'::uuid,
  '1a10bf3a-982e-47ce-aeec-9f72323d6f8c'::uuid,
  'c76b57a3-063a-4b0b-97ad-a67efadd99f0'::uuid,
  '4f3a2799-b2f0-4ae7-9da1-ab7fc2c956bf'::uuid
);

COMMIT;
