-- ============================================================================
-- Ehliyet Hocam — Paket A Görsel Güncellemesi (31 KGM/ISO Vektörel PNG)
-- ÖNCE: gorseller/yenilenen/paket_a/ klasöründeki 31 PNG dosyasını
--       Supabase Storage -> ehliyetSorulari/images/ klasörüne yükleyin.
-- SONRA: Bu SQL dosyasını Supabase SQL Editor'de çalıştırın.
-- ============================================================================

BEGIN;

-- 51d0a262 | v2_gs04_q02_girisi_olmayan_yol.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs04_q02_girisi_olmayan_yol.png', media_type = 'image' WHERE id = '51d0a262-e9fb-4c5f-b350-82dc8851f0d7'::uuid;
-- 0ef7ba48 | v2_gs05_q04_tasit_giremez.png (TT-3 Taşıt Giremez görseli + açıklama uyumu)
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs05_q04_tasit_giremez.png', media_type = 'image', explanation = 'Kırmızı çerçeveli, içi boş beyaz daire şeklindeki levha (TT-3), yolun taşıt trafiğine kapalı olduğunu (taşıt giremeyeceğini) bildirir.' WHERE id = '0ef7ba48-0c09-4fa8-8bdb-f223ce502566'::uuid;
-- e28f8fa1 | v2_gs06_q04_azami_hiz_50.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs06_q04_azami_hiz_50.png', media_type = 'image' WHERE id = 'e28f8fa1-b604-423a-a396-0b470de6b142'::uuid;
-- 2bff6de0 | v2_gs06_q06_kaygan_yol.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs06_q06_kaygan_yol.png', media_type = 'image' WHERE id = '2bff6de0-df94-4589-99c6-0b6140e13755'::uuid;
-- dfe3aa00 | v2_gs06_q12_duraklamak_park_yasak.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs06_q12_duraklamak_park_yasak.png', media_type = 'image' WHERE id = 'dfe3aa00-77e7-40e6-9cd2-ecfd0d65133b'::uuid;
-- 93075060 | v2_gs08_q04_gabari_yukseklik.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs08_q04_gabari_yukseklik.png', media_type = 'image' WHERE id = '93075060-3a4c-4607-86b6-21e1e6de59b7'::uuid;
-- de96976b | v2_pool_q036_yol_ver.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_pool_q036_yol_ver.png', media_type = 'image' WHERE id = 'de96976b-b8ac-4862-b8bb-3e6b4b27d3e3'::uuid;
-- 2befe741 | v2_gs07_q14_isaret_gruplari_b.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs07_q14_isaret_gruplari_b.png', media_type = 'image' WHERE id = '2befe741-6047-40c4-a2e1-40d47b161eca'::uuid;
-- a1b5fc4f | v2_gs08_q15_isaret_gruplari_c.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs08_q15_isaret_gruplari_c.png', media_type = 'image' WHERE id = 'a1b5fc4f-1710-438f-9c16-385c9c0ccd57'::uuid;
-- c4278225 | v2_gs03_q02_yol_ver_secenekler.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs03_q02_yol_ver_secenekler.png', media_type = 'image' WHERE id = 'c4278225-d33d-4b4f-93d5-1ecd5e8abfaa'::uuid;
-- 3403f621 | v2_gs06_q08_yol_cizgileri.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs06_q08_yol_cizgileri.png', media_type = 'image' WHERE id = '3403f621-efa8-4158-9d5a-e894b4f60ed9'::uuid;
-- 5539675d | v2_gs09_q07_yol_cizgileri.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs09_q07_yol_cizgileri.png', media_type = 'image' WHERE id = '5539675d-a274-4d41-8df3-857190f925fe'::uuid;
-- 0dc1331f | v2_gs03_q03_yol_cizgileri.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs03_q03_yol_cizgileri.png', media_type = 'image' WHERE id = '0dc1331f-5ba9-4fce-b0f8-21d44d4952d5'::uuid;
-- 5e9b13ed | v2_gs10_q08_yol_cizgileri_c.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs10_q08_yol_cizgileri_c.png', media_type = 'image' WHERE id = '5e9b13ed-c6c3-42b0-a7bf-e8622e98c6c1'::uuid;
-- 94e4dfc6 | v2_pool_q017_cift_devamli_cizgi.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_pool_q017_cift_devamli_cizgi.png', media_type = 'image' WHERE id = '94e4dfc6-4533-4443-b527-b2bd707f13fc'::uuid;
-- 078bfc26 | v2_gs08_q01_tarali_alan.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs08_q01_tarali_alan.png', media_type = 'image' WHERE id = '078bfc26-b47a-40b9-91b4-8a6c6fdd567c'::uuid;
-- fac5a447 | v2_gs05_q15_kirmizi_yesil_ok.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs05_q15_kirmizi_yesil_ok.png', media_type = 'image' WHERE id = 'fac5a447-f58c-4856-967f-dd65888fb295'::uuid;
-- 5dfde8ce | v2_gs03_q06_kirmizi_yesil_ok_kavsak.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs03_q06_kirmizi_yesil_ok_kavsak.png', media_type = 'image' WHERE id = '5dfde8ce-dcc0-4788-8983-2fced16a6f55'::uuid;
-- 0747ce9f | v2_gs04_q36_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs04_q36_yag_basinci.png', media_type = 'image' WHERE id = '0747ce9f-9999-474a-93e7-19971b261d43'::uuid;
-- de441c5e | v2_gs05_q35_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs05_q35_yag_basinci.png', media_type = 'image' WHERE id = 'de441c5e-6972-49bd-9502-1eb356da01a5'::uuid;
-- 6b6bd2ee | v2_gs06_q36_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs06_q36_yag_basinci.png', media_type = 'image' WHERE id = '6b6bd2ee-3b83-4664-b9c5-a56a1eb923de'::uuid;
-- c422f91d | v2_gs09_q45_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs09_q45_yag_basinci.png', media_type = 'image' WHERE id = 'c422f91d-2cd6-4f7e-b2a5-f543abe8bab7'::uuid;
-- bf24766e | v2_pool_q085_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_pool_q085_yag_basinci.png', media_type = 'image' WHERE id = 'bf24766e-2a8e-45be-962a-2d883e717c7c'::uuid;
-- db2dadbd | v2_gs11_q36_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs11_q36_yag_basinci.png', media_type = 'image' WHERE id = 'db2dadbd-f216-4414-bd2d-9742d2aba8d4'::uuid;
-- 53867b96 | v2_gs13_q39_yag_basinci.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs13_q39_yag_basinci.png', media_type = 'image' WHERE id = '53867b96-4718-40a9-985e-b028e9a8c8b3'::uuid;
-- 6d8ef3c4 | v2_gs07_q39_aku_sarj.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs07_q39_aku_sarj.png', media_type = 'image' WHERE id = '6d8ef3c4-8a54-4c80-94c6-88fb688a2faf'::uuid;
-- 545129b6 | v2_gs08_q39_aku_sarj.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs08_q39_aku_sarj.png', media_type = 'image' WHERE id = '545129b6-b2f6-44fe-b31b-926fbff5e843'::uuid;
-- f1dd2aab | v2_gs12_q39_aku_sarj.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs12_q39_aku_sarj.png', media_type = 'image' WHERE id = 'f1dd2aab-230b-4245-873f-bcda0d3dc8ac'::uuid;
-- 1bf7c35a | v2_gs03_q36_aku_sarj.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs03_q36_aku_sarj.png', media_type = 'image' WHERE id = '1bf7c35a-acb6-4d76-b256-7a291a8f90cd'::uuid;
-- 9bc492a2 | v2_gs05_q39_hararet.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_gs05_q39_hararet.png', media_type = 'image' WHERE id = '9bc492a2-b053-413f-8d75-2abac77763b0'::uuid;
-- 44f703b4 | v2_pool_q074_hararet.png
UPDATE public.questions SET image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/v2_pool_q074_hararet.png', media_type = 'image' WHERE id = '44f703b4-0d1e-473f-b73a-4fbb19c9bfde'::uuid;

COMMIT;
