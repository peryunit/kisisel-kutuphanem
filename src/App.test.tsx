import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('Kişisel Kütüphanem — Görsel Kitaplık ve Okuma Deneyimi', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('açılışta boş kitaplık gösterir, kitapları yan yana dizer, hover popup açar ve rafa tıklayınca listeler', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Açılışta boş kitaplık görünümü
    expect(screen.getByLabelText('Görsel kitaplık görünümü')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ İlk Kitabımı Ekle/i })).toBeInTheDocument();

    // Raflar & Odalar sekmesinden raf ekle
    await user.click(screen.getByRole('button', { name: /Raflar & Odalar/i }));
    await user.type(screen.getByLabelText(/^Oda/i), 'Salon');
    await user.type(screen.getByLabelText(/Kitaplık/i), 'Ceviz Kitaplık');
    await user.type(screen.getByLabelText(/^Raf/i), '2. Raf');
    await user.click(screen.getByRole('button', { name: 'Rafı Kaydet' }));

    // İki kitap ekle
    await user.click(screen.getByRole('button', { name: /Kitap Ekle/i }));
    await user.type(screen.getByLabelText(/Kitap Adı/i), 'Kürk Mantolu Madonna');
    await user.type(screen.getByLabelText(/Yazar/i), 'Sabahattin Ali');
    await user.type(screen.getByLabelText(/Yayınevi/i), 'Yapı Kredi Yayınları');
    await user.type(screen.getByLabelText(/Sayfa Sayısı/i), '160');
    await user.selectOptions(
      screen.getByLabelText(/Fiziksel Konum \/ Raf/i),
      screen.getByRole('option', { name: 'Salon · Ceviz Kitaplık · 2. Raf' })
    );
    await user.click(screen.getByRole('button', { name: '+ Kopya Ekle' }));
    await user.click(screen.getByRole('button', { name: 'Kitaplığa Ekle' }));

    await user.click(screen.getByRole('button', { name: /Kitaplığım/i }));

    // Kitap sırtı üzerine gelince ayrıntılı künye popup'ının açıldığını doğrula
    const spineButton = screen.getByRole('button', { name: 'Kürk Mantolu Madonna — Sabahattin Ali' });
    await user.hover(spineButton);

    const popup = screen.getByRole('region', {
      name: 'Kürk Mantolu Madonna — Ayrıntılı kitap künyesi',
    });
    expect(within(popup).getByText('Yapı Kredi Yayınları')).toBeInTheDocument();
    expect(within(popup).getByText('160')).toBeInTheDocument();
    expect(within(popup).getByText('2 kopya')).toBeInTheDocument();

    // Rafa tıklayınca o raftaki kitapların listelendiğini doğrula
    await user.click(screen.getByRole('button', { name: /Salon · Ceviz Kitaplık · 2\. Raf/i }));
    const selectedShelf = screen.getByRole('region', {
      name: 'Seçili Raf: Salon · Ceviz Kitaplık · 2. Raf',
    });
    expect(within(selectedShelf).getByText('Kürk Mantolu Madonna')).toBeInTheDocument();
    expect(within(selectedShelf).getByText('2 kopya')).toBeInTheDocument();
  });

  it('okuma takibi, ilerleme, değerlendirme, not/alıntı ve hedef yönetimini çalıştırır', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /\+ İlk Kitabımı Ekle/i }));
    await user.type(screen.getByLabelText(/Kitap Adı/i), 'İnce Memed');
    await user.type(screen.getByLabelText(/Yazar/i), 'Yaşar Kemal');
    await user.type(screen.getByLabelText(/Sayfa Sayısı/i), '400');
    await user.click(screen.getByRole('button', { name: 'Kitaplığa Ekle' }));

    // Kart görünümüne geç ve Okuma & Notlar penceresini aç
    await user.click(screen.getByRole('button', { name: 'Kart' }));
    await user.click(screen.getByRole('button', { name: 'İnce Memed için okuma takibi ve notlar' }));

    const dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByLabelText(/Okuma Durumu/i), 'reading');
    await user.type(dialog.getByLabelText(/Okunan Sayfa/i), '100');
    await user.click(dialog.getByRole('button', { name: '5 yıldız' }));
    await user.type(dialog.getByLabelText(/Kişisel Değerlendirme/i), 'Çok akıcı bir başlangıç.');
    await user.click(dialog.getByRole('button', { name: 'Okuma Bilgisini Kaydet' }));
    expect(dialog.getByText('Okuma bilgisi kaydedildi.')).toBeInTheDocument();

    await user.click(dialog.getByRole('button', { name: 'Alıntı Ekle' }));
    await user.type(dialog.getByLabelText(/Sayfa No/i), '48');
    await user.type(dialog.getByLabelText(/Alıntı Metni/i), 'Torosların eteğinde bahar erken gelir.');
    await user.click(dialog.getByLabelText(/Favori olarak işaretle/i));
    await user.click(dialog.getByRole('button', { name: 'Kaydet' }));

    expect(dialog.getByText(/Torosların eteğinde bahar erken gelir\./)).toBeInTheDocument();

    await user.click(dialog.getByRole('button', { name: 'Pencereyi kapat' }));
    expect(screen.getByText('100/400 sayfa (%25)')).toBeInTheDocument();
    expect(screen.getByText('1 not/alıntı')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Okuma & Notlar/i }));
    expect(screen.getByText(/Şu An Okuduklarım \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Torosların eteğinde bahar erken gelir\./)).toBeInTheDocument();

    const goalInput = screen.getByLabelText(/Hedef Kitap Sayısı/i);
    await user.clear(goalInput);
    await user.type(goalInput, '20');
    await user.click(screen.getByRole('button', { name: 'Hedefi Güncelle' }));
    expect(screen.getByText('0 / 20 kitap tamamlandı')).toBeInTheDocument();
  });

  it('ISBN araması ile katalog bilgilerini forma aktarır', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          'ISBN:9789753638029': {
            title: 'Kuyucaklı Yusuf',
            authors: [{ name: 'Sabahattin Ali' }],
          },
        }),
      })
    );

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /\+ İlk Kitabımı Ekle/i }));
    await user.type(screen.getByLabelText('ISBN ile Bul'), '9789753638029');
    await user.click(screen.getByRole('button', { name: 'Ara' }));
    expect(await screen.findByText('Kuyucaklı Yusuf')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bilgileri Forma Aktar' }));
    await user.click(screen.getByRole('button', { name: 'Kitaplığa Ekle' }));

    expect(screen.getByText('Kuyucaklı Yusuf')).toBeInTheDocument();
  });

  it('Sırala butonu menüsüyle isme ve yazara göre sıralama yapar', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /\+ İlk Kitabımı Ekle/i }));
    await user.type(screen.getByLabelText(/Kitap Adı/i), 'Zeytindağı');
    await user.type(screen.getByLabelText(/Yazar/i), 'Falih Rıfkı Atay');
    await user.click(screen.getByRole('button', { name: 'Kitaplığa Ekle' }));

    await user.click(screen.getByRole('button', { name: /Kitap Ekle/i }));
    await user.type(screen.getByLabelText(/Kitap Adı/i), 'Araba Sevdası');
    await user.type(screen.getByLabelText(/Yazar/i), 'Recaizade Mahmut Ekrem');
    await user.click(screen.getByRole('button', { name: 'Kitaplığa Ekle' }));

    await user.click(screen.getByRole('button', { name: 'Liste' }));

    // Sırala menüsünü aç ve İsme göre (A → Z) seç
    await user.click(screen.getByRole('button', { name: /Sırala:/i }));
    await user.click(screen.getByRole('menuitemradio', { name: 'İsme göre (A → Z)' }));

    const headingsAfterTitleSort = screen.getAllByRole('heading', { level: 2 });
    expect(headingsAfterTitleSort[0]).toHaveTextContent('Araba Sevdası');
    expect(headingsAfterTitleSort[1]).toHaveTextContent('Zeytindağı');

    // Yazara göre (Z → A) seç
    await user.click(screen.getByRole('button', { name: /Sırala:/i }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Yazara göre (Z → A)' }));

    const headingsAfterAuthorDesc = screen.getAllByRole('heading', { level: 2 });
    expect(headingsAfterAuthorDesc[0]).toHaveTextContent('Araba Sevdası');
    expect(headingsAfterAuthorDesc[1]).toHaveTextContent('Zeytindağı');
  });

  it('Hesap / Yedek penceresini açar, yerel modu ve bulut giriş formunu gösterir', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Hesap / Yedek' }));

    let dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Hesap, Bulut ve Yedekleme')).toBeInTheDocument();
    expect(dialog.getByText('Şu an Yerel Modda çalışıyorsunuz')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'JSON Yedek İndir' })).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'CSV (Excel) İndir' })).toBeInTheDocument();

    unmount();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co/rest/v1/');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');

    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Hesap / Yedek' }));
    dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Bulut Hesabı (Supabase)')).toBeInTheDocument();
    expect(dialog.getByLabelText('E-posta')).toBeInTheDocument();
  });
});
