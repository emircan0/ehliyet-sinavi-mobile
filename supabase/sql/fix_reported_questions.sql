-- 1. Kasisli yol işareti sorusu (Aktif + yeni A-B-C-D görseli)
UPDATE public.questions
SET
  is_active = true,
  image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/kasisli_yol_secenekler.png',
  options = '["A", "B", "C", "D"]'::jsonb,
  correct_option = 0
WHERE id = '135248e1-2a25-4da6-b243-442382c41ec5'::uuid;

-- 2. Tehlikeli viraj yön levhası sorusu (Aktif + yeni A-B-C-D görseli)
UPDATE public.questions
SET
  is_active = true,
  image_url = 'https://frrerflkeorjlkknvexe.supabase.co/storage/v1/object/public/ehliyetSorulari/images/tehlikeli_viraj_yon_secenekler.png',
  options = '["A", "B", "C", "D"]'::jsonb,
  correct_option = 0
WHERE id = 'e59d8a05-1a7e-4405-ad5b-da3c8a509aef'::uuid;

-- 3. Numaralandırması eksik "Kavşakta öncelik sıralaması" sorusu
UPDATE public.questions
SET
  content = 'Kavşakta trafik görevlisi, trafik levhası ve ışıklı işaret cihazı aynı anda bulunuyorsa sürücülerin uyması gereken öncelik sıralaması nasıl olmalıdır?',
  options = '["Trafik levhası - Işıklı işaret cihazı - Trafik görevlisi", "Işıklı işaret cihazı - Trafik görevlisi - Trafik levhası", "Trafik görevlisi - Işıklı işaret cihazı - Trafik levhası", "Trafik görevlisi - Trafik levhası - Işıklı işaret cihazı"]'::jsonb,
  correct_option = 2
WHERE id = '87626241-1281-4dae-93d9-7e7c8fb10afd'::uuid;

-- 4. Satır sonları yapışık olan Heimlich manevrası sorusu
UPDATE public.questions
SET content = E'Solunum yolu tıkanıklığı yaşayan dört kazazedeye ait belirtiler aşağıda verilmiştir:\n\nI. Konuşabiliyor.\nII. Öksürüyor ve nefes alabiliyor.\nIII. Rengi morarmış ve nefes alamıyor.\nIV. Konuşamıyor ve acı çekerek ellerini boynuna götürüyor.\n\nBuna göre bu kazazedelerden hangilerine "Heimlich manevrası" uygulanmalıdır?'
WHERE id = '4a91d703-d700-43bd-8888-3563ed191873'::uuid;

-- 5. İlgili bekleyen kullanıcı raporlarını çözüldü olarak işaretle
UPDATE public.reported_questions
SET status = 'resolved'
WHERE status = 'pending'
  AND question_id IN (
    '135248e1-2a25-4da6-b243-442382c41ec5'::uuid,
    'e59d8a05-1a7e-4405-ad5b-da3c8a509aef'::uuid,
    '87626241-1281-4dae-93d9-7e7c8fb10afd'::uuid
  );
