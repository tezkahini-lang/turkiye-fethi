import { lang } from './i18n'

export interface OttomanQuestion {
  id: string
  /** Turkish plate numbers (1..81) this question relates to */
  provinces?: number[]
  /** Exact district names (as in public/atlas/index.json) this question specifically relates to */
  districts?: string[]
  topic: string
  prompt: string
  choices: [string, string, string, string]
  correct: number
  fact: string
}

export interface QuizContext {
  targetProvinceId?: number
  targetDistrictName?: string
  targetProvinceName?: string
  homeProvinceId?: number
  homeDistrictName?: string
  homeProvinceName?: string
}

export type QuizMatchScope = 'target-district' | 'target-province' | 'home-district' | 'home-province' | 'general'

export interface PickedOttomanQuestion {
  question: OttomanQuestion
  scope: QuizMatchScope
  badge: string
  /** Shuffled display choices referencing original indices */
  shuffled: Array<{ idx: number; text: string }>
}

function normTr(s?: string): string {
  if (!s) return ''
  return s
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
}

function hashStr(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Authentic, knowledge-based Ottoman & Anatolian history question bank.
 * Covers all 81 provinces of Turkey, notable historic districts, and rich Ottoman
 * statecraft, military, naval, scientific, architectural, and cultural knowledge.
 * Zero mechanical ruler-order or year-guessing filler.
 */
export const OTTOMAN_QUESTIONS: OttomanQuestion[] = [
  // ============================================================
  // 1–10: ADANA · ADIYAMAN · AFYONKARAHİSAR · AĞRI · AMASYA
  //       ANKARA · ANTALYA · ARTVİN · AYDIN · BALIKESİR
  // ============================================================
  {
    id: 'p01-adana',
    provinces: [1],
    topic: 'Adana · Çukurova Tarihi',
    prompt: 'Adana ve Çukurova yöresinde hüküm sürüp Yavuz Sultan Selim döneminde Osmanlı’ya bağlanan Türkmen beyliği hangisidir?',
    choices: ['Ramazanoğulları', 'Karesioğulları', 'Candaroğulları', 'Saruhanoğulları'],
    correct: 0,
    fact: 'Ramazanoğulları’nın katılımıyla Çukurova ve Mısır seferi yolu Osmanlı güvencesine girdi; Adana Ulu Camii bu dönemin en önemli eseridir.',
  },
  {
    id: 'p01-kozan',
    provinces: [1],
    districts: ['Kozan'],
    topic: 'Kozan (Sis) · Toros Geçitleri',
    prompt: 'Tarihte “Sis” adıyla anılan ve sarp kayalıklar üzerine kurulu kalesiyle Çukurova’yı Toros geçitlerinden koruyan Adana ilçesi hangisidir?',
    choices: ['Kozan', 'Ceyhan', 'Karataş', 'Pozantı'],
    correct: 0,
    fact: 'Kozan (Sis) Kalesi, Kilikya’dan İç Anadolu’ya uzanan dağ geçitlerinin kilidi olarak yüzyıllarca stratejik önem taşıdı.',
  },
  {
    id: 'p02-kahta',
    provinces: [2],
    districts: ['Kâhta'],
    topic: 'Adıyaman · Nemrut & Cendere',
    prompt: 'Adıyaman’ın Kâhta ilçesinde yer alan, Kommagene Krallığı’ndan kalma dev taş heykelleriyle ünlü UNESCO mirası dağ hangisidir?',
    choices: ['Nemrut Dağı', 'Erciyes Dağı', 'Süphan Dağı', 'Kaz Dağı'],
    correct: 0,
    fact: 'Kâhta’daki Nemrut Dağı tümülüsü ile yakınındaki Roma dönemi Cendere Köprüsü Anadolu’nun en görkemli tarihî yapılarındandır.',
  },
  {
    id: 'p03-afyon',
    provinces: [3],
    topic: 'Afyonkarahisar · Karahisar Kalesi',
    prompt: 'Volkanik bir kaya kütlesi üzerine kurulu Karahisar Kalesi’ni Selçuklular döneminde güçlendirip “Karahisar-ı Sahip” adını veren devlet adamı kimdir?',
    choices: ['Sahip Ata Fahreddin Ali', 'Nizamülmülk', 'Çandarlı Halil Paşa', 'Sokullu Mehmed Paşa'],
    correct: 0,
    fact: 'Anadolu Selçuklu veziri Sahip Ata, Afyon’da kurduğu beylik ve vakıf eserleriyle kente “Karahisar-ı Sahip” adını kazandırdı.',
  },
  {
    id: 'p04-dogubayazit',
    provinces: [4],
    districts: ['Doğubayazıt'],
    topic: 'Doğubayazıt · İshak Paşa Sarayı',
    prompt: 'Ağrı’nın Doğubayazıt ilçesinde Osmanlı, Selçuklu ve Fars mimarisini birleştiren ve merkezi ısıtma sistemine sahip tarihî yapı hangisidir?',
    choices: ['İshak Paşa Sarayı', 'Topkapı Sarayı', 'Dolmabahçe Sarayı', 'Beylerbeyi Sarayı'],
    correct: 0,
    fact: 'Yapımı 1784’te tamamlanan İshak Paşa Sarayı, duvarların içinden geçen sıcak hava kanallarıyla Osmanlı döneminin mühendislik harikalarındandır.',
  },
  {
    id: 'p05-amasya',
    provinces: [5],
    topic: 'Amasya · Şehzadeler Şehri',
    prompt: 'Yeşilırmak kıyısındaki konumuyla Osmanlı tarihinde en çok şehzadenin sancak beyliği yaptığı ve eğitim gördüğü Anadolu şehri hangisidir?',
    choices: ['Amasya', 'Kars', 'Burdur', 'Hakkâri'],
    correct: 0,
    fact: 'Yıldırım Bayezid, Çelebi Mehmed, II. Murad, Fatih ve Yavuz Sultan Selim gibi pek çok padişah devlet tecrübesini Amasya Sancağı’nda kazandı.',
  },
  {
    id: 'p05-merzifon',
    provinces: [5],
    districts: ['Merzifon'],
    topic: 'Merzifon · Kara Mustafa Paşa',
    prompt: '1683 II. Viyana Kuşatması’nda Osmanlı ordusuna komuta eden ve memleketinde kendi adıyla anılan büyük bir külliye yaptıran sadrazam kimdir?',
    choices: ['Merzifonlu Kara Mustafa Paşa', 'Köprülü Mehmed Paşa', 'Pargalı İbrahim Paşa', 'Gedik Ahmed Paşa'],
    correct: 0,
    fact: 'Merzifonlu Kara Mustafa Paşa’nın 1666’da yaptırdığı cami, bedesten ve şadırvan Merzifon’un merkezinde hâlâ ayaktadır.',
  },
  {
    id: 'p06-ankara',
    provinces: [6],
    topic: 'Ankara · Ahi Cumhuriyeti',
    prompt: '14. yüzyılda Ankara’yı bir esnaf ve dayanışma merkezi hâline getirerek Osmanlı’ya devreden Anadolu teşkilatı hangisidir?',
    choices: ['Ahiler (Ahilik Teşkilatı)', 'Yeniçeriler', 'Sekbanlar', 'Bostancılar'],
    correct: 0,
    fact: 'Ankara Ahileri, esnaf ahlakı ve şehir savunmasıyla düzen kurmuş; I. Murad döneminde şehri barışla Osmanlı yönetimine bağlamıştır.',
  },
  {
    id: 'p06-cubuk',
    provinces: [6],
    districts: ['Çubuk'],
    topic: 'Çubuk · 1402 Meydan Savaşı',
    prompt: '1402 yılında Yıldırım Bayezid ile Timur’un ordularını karşı karşıya getiren ve 11 yıllık Fetret Devri’ni başlatan savaş hangi ovada yapıldı?',
    choices: ['Çubuk Ovası (Ankara Savaşı)', 'Malazgirt Ovası', 'Otlukbeli Ovası', 'Çaldıran Ovası'],
    correct: 0,
    fact: 'Ankara’nın Çubuk Ovası’nda yapılan savaş sonrası dağılan birliği Çelebi Mehmed yeniden kurarak “devletin ikinci kurucusu” sayıldı.',
  },
  {
    id: 'p06-beypazari',
    provinces: [6],
    districts: ['Beypazarı'],
    topic: 'Beypazarı · İpek Yolu & Telkâri',
    prompt: 'Osmanlı’da sipahi beylerinin ticaret merkezi olduğu için adını alan ve gümüş telkâri işçiliğiyle ünlü Ankara ilçesi hangisidir?',
    choices: ['Beypazarı', 'Nallıhan', 'Polatlı', 'Haymana'],
    correct: 0,
    fact: 'İstanbul–Bağdat kervan yolu üzerindeki Beypazarı, Osmanlı konakları, Suluhan Kervansarayı ve gümüş sanatıyla tanınır.',
  },
  {
    id: 'p07-antalya',
    provinces: [7],
    topic: 'Antalya · Teke Sancağı',
    prompt: 'Antalya ve Göller Yöresi çevresinde kurulup Osmanlı’nın Akdeniz’e açılan önemli liman sancağına adını veren beylik hangisidir?',
    choices: ['Teke (Hamitoğulları) Beyliği', 'Candaroğulları', 'Eretna Beyliği', 'Dulkadiroğulları'],
    correct: 0,
    fact: 'Teke Sancağı, hem Akdeniz ticareti hem de donanmaya kereste ve denizci sağlayan stratejik bir Osmanlı bölgesiydi.',
  },
  {
    id: 'p07-alanya',
    provinces: [7],
    districts: ['Alanya'],
    topic: 'Alanya · Kızılkule & Tersane',
    prompt: '1221’de Alanya’yı fethedip Kızılkule’yi ve Akdeniz’in ilk Selçuklu tersanesini inşa ettiren hükümdar kimdir?',
    choices: ['I. Alâeddin Keykubad', 'Alparslan', 'Kılıç Arslan', 'Osman Gazi'],
    correct: 0,
    fact: 'Alâeddin Keykubad şehre “Alâiye” adını verdi; 5 gözlü tarihî tersane Osmanlı donanması tarafından da yüzyıllarca kullanıldı.',
  },
  {
    id: 'p08-artvin',
    provinces: [8],
    topic: 'Artvin · Çoruh & Livane',
    prompt: 'Tarihte “Livane” adıyla bilinen Artvin ve Çoruh Vadisi hangi padişahın Doğu seferleri sürecinde Osmanlı topraklarına katıldı?',
    choices: ['Yavuz Sultan Selim ve Kanuni dönemi', 'Orhan Gazi dönemi', 'Yıldırım Bayezid dönemi', 'III. Selim dönemi'],
    correct: 0,
    fact: 'Çoruh boylarındaki sarp kaleler Kanuni döneminde kesin olarak Osmanlı’ya bağlandı; Şavşat ve Yusufeli geçitleri Kafkas sınırını korudu.',
  },
  {
    id: 'p09-aydin',
    provinces: [9],
    topic: 'Aydın · Umur Bey & Denizcilik',
    prompt: 'Aydın ve İzmir çevresinde güçlü bir donanma kurarak Ege’de Haçlılara karşı savaşan Aydınoğulları’nın ünlü denizci beyi kimdir?',
    choices: ['Gazi Umur Bey', 'Barbaros Hayreddin', 'Piri Reis', 'Turgut Reis'],
    correct: 0,
    fact: 'Aydınoğlu Gazi Umur Bey, Ege adalarına düzenlediği seferlerle Türk denizciliğinin öncülerinden biri oldu.',
  },
  {
    id: 'p10-balikesir',
    provinces: [10],
    topic: 'Balıkesir · Karesi Beyliği',
    prompt: 'Orhan Gazi döneminde Osmanlı’ya katılan ilk Anadolu beyliği olup donanması ve Hacı İlbeyi gibi komutanlarıyla Rumeli fethini hızlandıran beylik hangisidir?',
    choices: ['Karesioğulları', 'Menteşeoğulları', 'Ramazanoğulları', 'Karamanoğulları'],
    correct: 0,
    fact: 'Balıkesir ve Çanakkale merkezli Karesioğulları’nın katılımıyla Osmanlı ilk kez Marmara ve Ege’de deniz gücüne kavuştu.',
  },

  // ============================================================
  // 11–20: BİLECİK · BİNGÖL · BİTLİS · BOLU · BURDUR
  //        BURSA · ÇANAKKALE · ÇANKIRI · ÇORUM · DENİZLİ
  // ============================================================
  {
    id: 'p11-sogut',
    provinces: [11],
    districts: ['Söğüt'],
    topic: 'Söğüt · Osmanlı’nın Doğuşu',
    prompt: 'Ertuğrul Gazi’ye kışlak olarak verilen ve Osmanlı Beyliği’nin temellerinin atıldığı Bilecik ilçesi hangisidir?',
    choices: ['Söğüt', 'Bozüyük', 'Gölpazarı', 'Osmaneli'],
    correct: 0,
    fact: 'Kayı boyu yazları Domaniç yaylasında, kışları Söğüt’te konaklamış; Osman Gazi burada beyliğini ilan etmiştir.',
  },
  {
    id: 'p11-bilecik',
    provinces: [11],
    topic: 'Bilecik · Şeyh Edebali',
    prompt: '“İnsanı yaşat ki devlet yaşasın” öğüdüyle tanınan ve Bilecik’te türbesi bulunan Osmanlı’nın manevi kurucusu kimdir?',
    choices: ['Şeyh Edebali', 'Akşemseddin', 'Molla Gürani', 'Zenbilli Ali Efendi'],
    correct: 0,
    fact: 'Ahi önderi Şeyh Edebali, Osman Gazi’nin kayınpederi ve fikrî rehberi olarak devletin adalet anlayışına yön verdi.',
  },
  {
    id: 'p12-bingol',
    provinces: [12],
    topic: 'Bingöl · Çapakçur & Doğu Geçitleri',
    prompt: 'Osmanlı kayıtlarında “Çapakçur” adıyla anılan ve Çaldıran Seferi sonrasında Diyarbekir Eyaleti’ne bağlanan Doğu Anadolu ili hangisidir?',
    choices: ['Bingöl', 'Bolu', 'Burdur', 'Bartın'],
    correct: 0,
    fact: 'Tarihî adı Çapakçur olan Bingöl, Yavuz Sultan Selim döneminde Osmanlı’ya katılmış; Kiğı Kalesi bölgenin savunma merkezi olmuştur.',
  },
  {
    id: 'p13-ahlat',
    provinces: [13],
    districts: ['Ahlat'],
    topic: 'Ahlat · Kubbetü’l-İslam',
    prompt: 'Bitlis’in Ahlat ilçesinde bulunan ve dev oyma taşlarıyla Anadolu’daki en büyük Türk-İslam mezarlığı sayılan tarihî alan hangisidir?',
    choices: ['Ahlat Selçuklu Meydan Mezarlığı', 'Karacaahmet Mezarlığı', 'Eyüp Sultan Haziresi', 'Muradiye Haziresi'],
    correct: 0,
    fact: 'Orta Çağ’da “Kubbetü’l-İslam” diye anılan Ahlat’taki 8 binden fazla taş sanduka ve şahide, Anadolu’nun tapu senedi olarak görülür.',
  },
  {
    id: 'p13-bitlis',
    provinces: [13],
    topic: 'Bitlis · İdris-i Bitlisi',
    prompt: 'Çaldıran Seferi sonrasında Doğu Anadolu beylerinin barış içinde Osmanlı’ya bağlanmasında kilit rol oynayan Bitlisli tarihçi ve devlet adamı kimdir?',
    choices: ['İdris-i Bitlisi', 'Katip Çelebi', 'Naima Efendi', 'Peçevi İbrahim'],
    correct: 0,
    fact: '“Heşt Behişt” adlı Osmanlı tarihinin yazarı İdris-i Bitlisi, diplomasiyle 25’ten fazla Doğu kalesinin kansız biçimde Osmanlı’ya katılmasını sağladı.',
  },
  {
    id: 'p14-goynuk-mudurnu',
    provinces: [14],
    districts: ['Göynük', 'Mudurnu'],
    topic: 'Bolu · Göynük & Akşemseddin',
    prompt: 'İstanbul’un fethinde Fatih Sultan Mehmed’in hocası olarak ordunun maneviyatını güçlendiren ve türbesi Bolu’nun Göynük ilçesinde bulunan âlim kimdir?',
    choices: ['Akşemseddin', 'Ali Kuşçu', 'Takiyüddin', 'Ebussuud Efendi'],
    correct: 0,
    fact: 'Hem büyük bir mutasavvıf hem de mikroorganizmaları tarihte ilk tarif eden hekimlerden olan Akşemseddin, ömrünün son yıllarını Göynük’te geçirdi.',
  },
  {
    id: 'p15-aglasun',
    provinces: [15],
    districts: ['Ağlasun'],
    topic: 'Burdur · Sagalassos & Göller Yöresi',
    prompt: 'Burdur’un Ağlasun ilçesinde yer alan ve iki bin yıldır suları hâlâ akan Antoninler Çeşmesi ile ünlü antik kent hangisidir?',
    choices: ['Sagalassos', 'Efes', 'Bergama', 'Hattuşaş'],
    correct: 0,
    fact: 'Torosların zirvesindeki Sagalassos ve Osmanlı döneminde Hamit Sancağı’nın merkezi olan Burdur, Göller Yöresi’nin kadim duraklarıdır.',
  },
  {
    id: 'p16-bursa',
    provinces: [16],
    topic: 'Bursa · İlk Büyük Başkent',
    prompt: '1326 yılında Bursa’yı fethederek Osmanlı Devleti’nin ilk büyük başkenti ve ipek ticaret merkezi hâline getiren padişah kimdir?',
    choices: ['Orhan Gazi', 'I. Murad', 'Yıldırım Bayezid', 'Fatih Sultan Mehmed'],
    correct: 0,
    fact: 'Bursa’nın fethiyle Osmanlı bir uç beyliğinden kurumsallaşmış bir devlete dönüştü; Koza Han ve Ulu Cami bu yükselişin simgesidir.',
  },
  {
    id: 'p16-iznik',
    provinces: [16],
    districts: ['İznik'],
    topic: 'İznik · İlk Medrese & Çini',
    prompt: 'Osmanlı’nın ilk medresesinin açıldığı (1331) ve sarayları süsleyen mavi-turkuaz çinileriyle dünyaca ünlü Bursa ilçesi hangisidir?',
    choices: ['İznik', 'Mudanya', 'Gemlik', 'Karacabey'],
    correct: 0,
    fact: 'Orhan Gazi’nin fethettiği İznik’te Davud-ı Kayseri ilk müderris oldu; İznik çinileri Topkapı’dan Sultanahmet’e Osmanlı sanatına damga vurdu.',
  },
  {
    id: 'p16-inegol',
    provinces: [16],
    districts: ['İnegöl'],
    topic: 'İnegöl · Turgut Alp',
    prompt: 'Osman Gazi’nin yakın silah arkadaşı olup İnegöl’ün fethini gerçekleştirerek buraya adını ve mirasını bırakan ünlü alp kimdir?',
    choices: ['Turgut Alp', 'Karamürsel Alp', 'Konur Alp', 'Akça Koca'],
    correct: 0,
    fact: 'Turgut Alp, 1299’da İnegöl’ü fethetti; bölgedeki Turgutalp köyü ve mezarı kuruluş destanının canlı hatırasıdır.',
  },
  {
    id: 'p17-gelibolu',
    provinces: [17],
    districts: ['Gelibolu', 'Eceabat'],
    topic: 'Gelibolu · Rumeli’ye İlk Adım',
    prompt: '1353 yılında Süleyman Paşa komutasında Osmanlı’nın Rumeli’de elde ettiği ve Balkan fetihlerinin üssü olan ilk kale hangisidir?',
    choices: ['Çimpe Kalesi (Gelibolu)', 'Belgrad Kalesi', 'Kilitbahir Kalesi', 'Varna Kalesi'],
    correct: 0,
    fact: 'Gelibolu’daki Çimpe Kalesi ile Osmanlı kalıcı olarak Avrupa yakasına geçti; Gelibolu daha sonra Osmanlı’nın ilk büyük deniz üssü oldu.',
  },
  {
    id: 'p17-canakkale',
    provinces: [17],
    topic: 'Çanakkale · Boğaz Kaleleri',
    prompt: 'Fatih Sultan Mehmed’in İstanbul’un güvenliği için Çanakkale Boğazı’nın en dar yerine karşılıklı yaptırdığı iki kale hangisidir?',
    choices: ['Kilitbahir ve Kale-i Sultaniye (Çimenlik)', 'Rumeli ve Anadolu Hisarı', 'Yedikule ve Kuleli', 'Bodrum ve Marmaris Kalesi'],
    correct: 0,
    fact: '“Denizin kilidi” anlamına gelen Kilitbahir ve karşısındaki Çimenlik Kalesi, 1462’den itibaren yabancı gemilerin boğazdan izinsiz geçişini önledi.',
  },
  {
    id: 'p18-cankiri',
    provinces: [18],
    topic: 'Çankırı · Taş Mescit & Tuz',
    prompt: 'Selçuklu döneminden kalma Taş Mescit Darüşşifası ve binlerce yıldır işletilen dev kaya tuzu mağarasıyla tanınan İç Anadolu ili hangisidir?',
    choices: ['Çankırı', 'Kırıkkale', 'Yozgat', 'Aksaray'],
    correct: 0,
    fact: '1235’te yapılan Çankırı Taş Mescit, Anadolu’nun en eski tıp okullarından ve şifahanelerinden biridir.',
  },
  {
    id: 'p19-bogazkale',
    provinces: [19],
    districts: ['Boğazkale'],
    topic: 'Çorum · Hattuşaş & Boğazkale',
    prompt: 'Çorum’un Boğazkale ilçesinde yer alan ve tarihin bilinen ilk yazılı barış antlaşması Kadeş’in kil tabletlerinin bulunduğu Hitit başkenti hangisidir?',
    choices: ['Hattuşaş', 'Gordion', 'Truva', 'Sardes'],
    correct: 0,
    fact: 'UNESCO Dünya Mirası Hattuşaş, Anadolu’nun devlet geleneğinin 3500 yılı aşkın köklerini gözler önüne serer.',
  },
  {
    id: 'p19-iskilip',
    provinces: [19],
    districts: ['İskilip'],
    topic: 'İskilip · Şeyhülislam Ebussuud',
    prompt: 'Kanuni Sultan Süleyman döneminde 30 yıl Şeyhülislamlık yaparak Osmanlı hukukuna yön veren büyük bilgin hangi Çorum ilçesindendir?',
    choices: ['İskilip (Ebussuud Efendi)', 'Osmancık', 'Sungurlu', 'Alaca'],
    correct: 0,
    fact: 'İskilipli Ebussuud Efendi, örfi hukuk ile şer’i hukuku uyumlu hâle getiren kanunnameleriyle “Hoca Çelebi” olarak anıldı.',
  },
  {
    id: 'p20-denizli',
    provinces: [20],
    districts: ['Pamukkale'],
    topic: 'Denizli · İnançoğulları & Dokuma',
    prompt: 'Osmanlı saraylarına yüzyıllarca ince ipek ve pamuklu kumaş dokuyan, ayrıca Hierapolis ve travertenleriyle ünlü Ege ili hangisidir?',
    choices: ['Denizli (Ladik & Buldan)', 'Uşak', 'Muğla', 'Burdur'],
    correct: 0,
    fact: 'Denizli’nin Buldan dokumaları Osmanlı sarayında kaftan ve gömlek yapımında kullanılmış, Akhan Kervansarayı kervanları ağırlamıştır.',
  },

  // ============================================================
  // 21–30: DİYARBAKIR · EDİRNE · ELAZIĞ · ERZİNCAN · ERZURUM
  //        ESKİŞEHİR · GAZİANTEP · GİRESUN · GÜMÜŞHANE · HAKKÂRİ
  // ============================================================
  {
    id: 'p21-diyarbakir',
    provinces: [21],
    topic: 'Diyarbakır · Surlar & El-Cezeri',
    prompt: '12. yüzyılda Artuklu Sarayı’nda (Diyarbakır-Cizre hattında) su saatleri ve otomatik makineler tasarlayarak sibernetiğin öncüsü sayılan bilgin kimdir?',
    choices: ['El-Cezeri', 'İbn-i Sina', 'Biruni', 'Uluğ Bey'],
    correct: 0,
    fact: 'El-Cezeri, Diyarbakır’da Artuklu hükümdarlarının himayesinde yazdığı “Kitabü’l-Hiyel” ile mekanik mühendisliğinin temelini attı.',
  },
  {
    id: 'p22-edirne',
    provinces: [22],
    topic: 'Edirne · Mimar Sinan’ın Zirvesi',
    prompt: 'Mimar Sinan’ın “ustalık eserim” dediği ve sekiz sütun üzerine oturan tek dev kubbesiyle Edirne’ye damga vuran cami hangisidir?',
    choices: ['Selimiye Camii', 'Süleymaniye Camii', 'Şehzade Camii', 'Sultanahmet Camii'],
    correct: 0,
    fact: '1568–1575 yıllarında inşa edilen Selimiye Camii, Osmanlı klasik mimarisinin zirvesi olarak UNESCO Dünya Mirası’ndadır.',
  },
  {
    id: 'p22-uzunkopru',
    provinces: [22],
    districts: ['Uzunköprü'],
    topic: 'Uzunköprü · Ergene Köprüsü',
    prompt: 'II. Murad’ın Rumeli seferlerinde bataklık Ergene Nehri’ni aşmak için yaptırdığı ve 174 kemeriyle dünyanın en uzun taş köprüsü sayılan eser nerededir?',
    choices: ['Uzunköprü (Edirne)', 'Malkara (Tekirdağ)', 'Lüleburgaz (Kırklareli)', 'Biga (Çanakkale)'],
    correct: 0,
    fact: 'Mimar Muslihiddin’in 1426–1443 yıllarında inşa ettiği 1392 metrelik taş köprü, kurulduğu ilçeye de adını vermiştir.',
  },
  {
    id: 'p23-elazig',
    provinces: [23],
    districts: ['Elâzığ Merkez', 'Palu'],
    topic: 'Elazığ · Harput Kalesi',
    prompt: 'Elazığ’da “Süt Kalesi” efsanesiyle de anılan, Artuklular ve Osmanlılar döneminde bölgenin yönetim ve ilim merkezi olan kadim kale hangisidir?',
    choices: ['Harput Kalesi', 'Kemah Kalesi', 'Zil Kale', 'Mamure Kalesi'],
    correct: 0,
    fact: 'Harput, eğik minareli Ulu Camii, medreseleri ve Palu Kalesi ile Doğu Anadolu’nun en köklü kültür havzalarındandır.',
  },
  {
    id: 'p24-otlukbeli',
    provinces: [24],
    districts: ['Otlukbeli', 'Kemaliye'],
    topic: 'Erzincan · 1473 Otlukbeli Zaferi',
    prompt: '1473 yılında Fatih Sultan Mehmed’in ateşli silah üstünlüğüyle Akkoyunlu hükümdarı Uzun Hasan’ı mağlup ettiği tarihî savaş hangisidir?',
    choices: ['Otlukbeli Savaşı', 'Çaldıran Savaşı', 'Mercidabık Savaşı', 'Turnadağ Savaşı'],
    correct: 0,
    fact: 'Erzincan’ın Otlukbeli mevkiindeki bu kesin zaferle Doğu Anadolu’da Osmanlı hâkimiyetinin önü açıldı.',
  },
  {
    id: 'p25-erzurum',
    provinces: [25],
    topic: 'Erzurum · Çifte Minareli Medrese',
    prompt: 'Taç kapısındaki hayat ağacı, çift başlı kartal ve ejder kabartmalarıyla Erzurum’un simgesi hâline gelen Anadolu Selçuklu eseri hangisidir?',
    choices: ['Çifte Minareli Medrese', 'Gök Medrese', 'Buruciye Medresesi', 'İnce Minareli Medrese'],
    correct: 0,
    fact: '13. yüzyıl sonlarında inşa edilen Çifte Minareli Medrese ile Yakutiye Medresesi, Erzurum’un köklü ilim geleneğinin şahitleridir.',
  },
  {
    id: 'p25-oltu',
    provinces: [25],
    districts: ['Oltu'],
    topic: 'Oltu · Siyah İnci & Taş İşçiliği',
    prompt: 'Erzurum’un Oltu ilçesinde çıkarılıp işlendikçe parlayan ve Osmanlı’dan beri tespih ile takı yapımında kullanılan değerli taş hangisidir?',
    choices: ['Oltu Taşı', 'Lületaşı', 'Zultanit', 'Obsidyen'],
    correct: 0,
    fact: 'Yüksek karbonlu organik bir fosil taş olan Oltu taşı, Erzurum el sanatlarının dünyaca tanınan simgesidir.',
  },
  {
    id: 'p26-eskisehir',
    provinces: [26],
    districts: ['Sivrihisar', 'Seyitgazi'],
    topic: 'Eskişehir · Yunus Emre & Karacahisar',
    prompt: 'Osman Gazi’nin 1288’de fethedip kendi adına ilk hutbeyi okuttuğu ve Eskişehir’de yer alan stratejik kale hangisidir?',
    choices: ['Karacahisar Kalesi', 'Koyunhisar Kalesi', 'Yarhisar Kalesi', 'Bilecik Kalesi'],
    correct: 0,
    fact: 'Karacahisar’da Dursun Fakih’in okuduğu hutbe Osmanlı’nın bağımsızlık yürüyüşünün dönüm noktalarındandır; Eskişehir ayrıca Yunus Emre diyarıdır.',
  },
  {
    id: 'p27-gaziantep',
    provinces: [27],
    topic: 'Gaziantep · Ayıntab Kalesi & İpek Yolu',
    prompt: 'Tarihte “Ayıntab” adıyla anılan, 1516 Mercidabık Seferi’nde Osmanlı’ya katılıp hanları ve bakırcılığıyla İpek Yolu’nun gözdesi olan şehir hangisidir?',
    choices: ['Gaziantep', 'Adana', 'Kilis', 'Osmaniye'],
    correct: 0,
    fact: 'Ayıntab, Osmanlı döneminde Halep Eyaleti’nin en canlı zanaat, ticaret ve kalemkârlık merkezlerinden biriydi.',
  },
  {
    id: 'p28-giresun',
    provinces: [28],
    districts: ['Şebinkarahisar', 'Tirebolu'],
    topic: 'Giresun · Şebinkarahisar & Kiraz',
    prompt: 'Antik çağda kirazın Avrupa’ya yayıldığı liman olan ve Fatih’in 1473’te fethettiği meşhur Şebinkarahisar Kalesi’ni barındıran Karadeniz ili hangisidir?',
    choices: ['Giresun', 'Ordu', 'Rize', 'Artvin'],
    correct: 0,
    fact: 'Latince “Cerasus” adıyla kiraza isim veren Giresun ile iç kesimdeki sarp Şebinkarahisar Kalesi Karadeniz’in kilit noktalarındandır.',
  },
  {
    id: 'p29-gumushane',
    provinces: [29],
    districts: ['Torul'],
    topic: 'Gümüşhane · Darphane Madenleri',
    prompt: 'Osmanlı Devleti’nin yüzyıllarca gümüş ve bakır ihtiyacını karşılayarak kendi darphanesini çalıştıran Doğu Karadeniz ili hangisidir?',
    choices: ['Gümüşhane', 'Bayburt', 'Artvin', 'Sinop'],
    correct: 0,
    fact: 'Zengin gümüş madenleri nedeniyle Osmanlı döneminde “Gümüşhane” adını alan kentte akçe basılan darphaneler kurulmuştur.',
  },
  {
    id: 'p30-hakkari',
    provinces: [30],
    topic: 'Hakkâri · Meydan Medresesi',
    prompt: '1700 yılında İbrahim Bey tarafından inşa edilen ve kesme taş işçiliğiyle Hakkâri’nin en önemli Osmanlı dönemi eğitim yapısı sayılan eser hangisidir?',
    choices: ['Meydan Medresesi', 'İshak Paşa Sarayı', 'Zinciriye Medresesi', 'Kasımiye Medresesi'],
    correct: 0,
    fact: 'Çölemerik (Hakkâri) sarp dağ geçitleri üzerinde Osmanlı’nın güneydoğu sınır muhafızlığını yapan tarihî bir sancak merkeziydi.',
  },

  // ============================================================
  // 31–40: HATAY · ISPARTA · MERSİN · İSTANBUL · İZMİR
  //        KARS · KASTAMONU · KAYSERİ · KIRKLARELİ · KIRŞEHİR
  // ============================================================
  {
    id: 'p31-hatay',
    provinces: [31],
    districts: ['Antakya', 'Payas'],
    topic: 'Hatay · Sokullu Payas Külliyesi',
    prompt: 'Hatay’ın Payas ilçesinde hac ve kervan yolcularını ağırlamak için Mimar Sinan’a yaptırılan dev menzil külliyesi kimin adını taşır?',
    choices: ['Sokullu Mehmed Paşa', 'Pargalı İbrahim Paşa', 'Çandarlı Halil Paşa', 'Lala Mustafa Paşa'],
    correct: 0,
    fact: '1574’te tamamlanan Payas Sokullu Külliyesi; kervansarayı, arastası, camisi ve hamamıyla Hac Yolu’nun en görkemli durağıdır.',
  },
  {
    id: 'p32-egirdir',
    provinces: [32],
    districts: ['Eğirdir', 'Yalvaç'],
    topic: 'Isparta · Hamitoğulları & Eğirdir',
    prompt: 'Göller Yöresi’nde hüküm sürüp Eğirdir’i başkent yapan ve I. Murad döneminde topraklarının bir kısmını Osmanlı’ya satan beylik hangisidir?',
    choices: ['Hamitoğulları', 'Eşrefoğulları', 'Menteşeoğulları', 'Saruhanoğulları'],
    correct: 0,
    fact: 'Eğirdir’deki Dündar Bey Medresesi ve Yalvaç’taki Pisidia Antiokheia kenti Isparta’nın zengin tarihî mirasını taşır.',
  },
  {
    id: 'p33-tarsus',
    provinces: [33],
    districts: ['Tarsus', 'Silifke', 'Anamur'],
    topic: 'Mersin · Anamur & Silifke Kaleleri',
    prompt: 'Mersin’in Anamur kıyısında denize sıfır konumu, hendekleri ve 39 burcuyla Türkiye’nin en iyi korunmuş kıyı kalelerinden biri hangisidir?',
    choices: ['Mamure Kalesi', 'Alanya Kalesi', 'Bodrum Kalesi', 'Amasra Kalesi'],
    correct: 0,
    fact: 'Karamanoğulları ve Osmanlılarca onarılan Mamure Kalesi, Akdeniz’de Kıbrıs’a karşı en yakın kara savunma üssü olarak kullanıldı.',
  },
  {
    id: 'p34-halic',
    provinces: [34],
    districts: ['Fatih', 'Beyoğlu', 'Beşiktaş'],
    topic: 'İstanbul · 1453 Haliç Mucizesi',
    prompt: '1453 İstanbul Kuşatması’nda Bizans’ın Haliç girişine gerdiği zinciri aşmak için Osmanlı gemileri karadan hangi güzergâhtan yürütüldü?',
    choices: ['Dolmabahçe’den Galata sırtlarıyla Kasımpaşa’ya', 'Üsküdar’dan Kadıköy’e', 'Sarıyer’den Tarabya’ya', 'Bakırköy’den Yedikule’ye'],
    correct: 0,
    fact: 'Yağlı kızaklar üzerinde bir gecede Haliç’e indirilen donanma, Bizans savunmasını iki cepheye bölerek fethin kilidini açtı.',
  },
  {
    id: 'p34-sahi',
    provinces: [34],
    districts: ['Fatih'],
    topic: 'İstanbul · Şahi Topları',
    prompt: 'İstanbul’un bin yıllık çift katlı surlarında gedik açan dev Şahi toplarının dökümünde Fatih Sultan Mehmed’in görevlendirdiği top döküm ustası kimdir?',
    choices: ['Usta Urban (Orban) ve Saruca Usta', 'Mimar Sinan', 'Piri Reis', 'Matrakçı Nasuh'],
    correct: 0,
    fact: 'Fatih’in bizzat balistik hesaplarına katıldığı Şahi topları yüzlerce kiloluk taş gülleleri bir kilometreden uzağa fırlatabiliyordu.',
  },
  {
    id: 'p34-hisar',
    provinces: [34],
    districts: ['Sarıyer', 'Beykoz'],
    topic: 'İstanbul · Boğazkesen Hisarı',
    prompt: 'Fatih Sultan Mehmed’in Karadeniz’den Bizans’a gelecek yardımları kesmek için 1452’de sadece dört ayda inşa ettirdiği hisar hangisidir?',
    choices: ['Rumeli Hisarı (Boğazkesen)', 'Yedikule Hisarı', 'Kilitbahir Kalesi', 'Riva Kalesi'],
    correct: 0,
    fact: 'Yıldırım Bayezid’in yaptırdığı Anadolu Hisarı’nın tam karşısına kurulan Rumeli Hisarı, Boğaz’ı tamamen Osmanlı toplarının menziline aldı.',
  },
  {
    id: 'p34-uskudar',
    provinces: [34],
    districts: ['Üsküdar'],
    topic: 'İstanbul · Üsküdar & Sürre Alayı',
    prompt: 'Osmanlı’da her yıl hac mevsimi öncesi Mekke ve Medine’ye hediyeler götüren “Sürre Alayı” Anadolu yolculuğuna İstanbul’un hangi semtinden uğurlanırdı?',
    choices: ['Üsküdar', 'Bakırköy', 'Sarıyer', 'Silivri'],
    correct: 0,
    fact: 'Asya’ya açılan kapı olan Üsküdar, aynı zamanda Mimar Sinan’ın Mihrimah Sultan ve Şemsi Paşa külliyelerine ev sahipliği yapar.',
  },
  {
    id: 'p35-izmir',
    provinces: [35],
    districts: ['Selçuk', 'Bergama', 'Ödemiş'],
    topic: 'İzmir · Çaka Bey & İlk Türk Donanması',
    prompt: '1081 yılında İzmir’de ilk Türk tersanesini ve donanmasını kurarak Türk Deniz Kuvvetleri’nin kuruluş tarihine adını yazdıran bey kimdir?',
    choices: ['Çaka Bey', 'Barbaros Hayreddin', 'Kemal Reis', 'Oruç Reis'],
    correct: 0,
    fact: 'İzmir’de 40 parçalık ilk Türk donanmasını inşa eden Çaka Bey, Midilli ve Sakız gibi Ege adalarını fethederek denizcilik çağını başlattı.',
  },
  {
    id: 'p35-cesme',
    provinces: [35],
    districts: ['Çeşme', 'Foça'],
    topic: 'Çeşme · 1770 Deniz Savaşı & Islahat',
    prompt: '1770’te Çeşme limanında Osmanlı donanmasının yakılmasının ardından modern deniz mühendisleri yetiştirmek için kurulan okul hangisidir?',
    choices: ['Mühendishane-i Bahr-i Hümayun', 'Enderun Mektebi', 'Sahn-ı Seman', 'Darülfünun'],
    correct: 0,
    fact: 'Çeşme felaketinin ardından Cezayirli Gazi Hasan Paşa’nın gayretiyle kurulan bu okul, bugünkü İTÜ ve Deniz Harp Okulu’nun temelidir.',
  },
  {
    id: 'p36-kars',
    provinces: [36],
    districts: ['Arpaçay', 'Sarıkamış'],
    topic: 'Kars · Ani & Doğu Serhaddi',
    prompt: 'Kars’ta Arpaçay kıyısında yer alan, 1064’te Sultan Alparslan tarafından fethedilen ve Anadolu’nun ilk Türk camilerinden Ebu’l Menuçehr’i barındıran kent hangisidir?',
    choices: ['Ani Harabeleri', 'Harput', 'Ahlat', 'Hasankeyf'],
    correct: 0,
    fact: 'İpek Yolu’nun Anadolu’ya giriş kapısı olan Ani, UNESCO Dünya Mirası listesinde yer alır; Kars Kalesi ise yüzyıllarca Doğu serhaddini korudu.',
  },
  {
    id: 'p37-kastamonu',
    provinces: [37],
    districts: ['İnebolu', 'Tosya'],
    topic: 'Kastamonu · Candaroğulları & Ahşap Sanat',
    prompt: 'Kastamonu’nun Kasaba köyünde tek bir çivi bile kullanılmadan çatma tekniğiyle yapılan ve UNESCO Dünya Mirası’na giren cami hangisidir?',
    choices: ['Mahmut Bey Camii', 'Ulu Cami', 'Nasrullah Camii', 'İsmail Bey Camii'],
    correct: 0,
    fact: '1366’da Candaroğulları döneminde yapılan Mahmut Bey Camii, kök boyalı ahşap tavan süslemeleriyle 650 yıldır ayaktadır.',
  },
  {
    id: 'p38-kayseri',
    provinces: [38],
    topic: 'Kayseri · Mimar Sinan & Gevher Nesibe',
    prompt: '1206 yılında Kayseri’de açılan ve dünyanın ilk tıp fakültesi ile hastanesi (şifahane) olarak kabul edilen Selçuklu eseri hangisidir?',
    choices: ['Gevher Nesibe Darüşşifası', 'Süleymaniye Darüşşifası', 'Divriği Darüşşifası', 'Bursa Yıldırım Darüşşifası'],
    correct: 0,
    fact: 'Kayseri aynı zamanda Osmanlı’nın büyük başmimarı Mimar Sinan’ın (Ağırnas köyü) doğduğu şehirdir.',
  },
  {
    id: 'p39-kirklareli',
    provinces: [39],
    districts: ['Lüleburgaz', 'Vize'],
    topic: 'Kırklareli · Sokullu Lüleburgaz Külliyesi',
    prompt: 'Kırklareli’nin Lüleburgaz ilçesinde İstanbul–Edirne ordusu ve kervanları için Mimar Sinan’ın tasarladığı büyük külliye kimin adına yapılmıştır?',
    choices: ['Sokullu Mehmed Paşa', 'Rüstem Paşa', 'Kılıç Ali Paşa', 'Piyale Paşa'],
    correct: 0,
    fact: 'Trakya’nın kalbindeki Lüleburgaz Külliyesi, cami, medrese, arasta, hamam ve kervansarayıyla Osmanlı şehir planlamasının örneğidir.',
  },
  {
    id: 'p40-kirsehir',
    provinces: [40],
    topic: 'Kırşehir · Ahi Evran & Cacabey',
    prompt: '13. yüzyılda Kırşehir’de esnaf dayanışması, kalite denetimi ve çıraklık eğitimi üzerine kurulu Ahilik teşkilatını örgütleyen önder kimdir?',
    choices: ['Ahi Evran', 'Hacı Bayram-ı Veli', 'Mevlana', 'Nasreddin Hoca'],
    correct: 0,
    fact: 'Kırşehir ayrıca 1272’de kurulan ve astronomi eğitimi verilen Cacabey Medresesi ile Anadolu bilim tarihinde özel bir yere sahiptir.',
  },

  // ============================================================
  // 41–50: KOCAELİ · KONYA · KÜTAHYA · MALATYA · MANİSA
  //        KAHRAMANMARAŞ · MARDİN · MUĞLA · MUŞ · NEVŞEHİR
  // ============================================================
  {
    id: 'p41-kocaeli',
    provinces: [41],
    districts: ['İzmit', 'Gebze'],
    topic: 'Kocaeli · Akça Koca & İzmit Tersanesi',
    prompt: 'Orhan Gazi döneminde İzmit ve çevresini fethederek bugünkü Kocaeli iline adını veren ünlü Osmanlı akıncı komutanı kimdir?',
    choices: ['Akça Koca', 'Samsa Çavuş', 'Turgut Alp', 'Mihaloğlu Ali Bey'],
    correct: 0,
    fact: 'İzmit (Nikomedia) fethedildikten sonra orman zenginliği sayesinde Osmanlı donanmasının başlıca gemi inşa tersanelerinden biri oldu.',
  },
  {
    id: 'p42-konya',
    provinces: [42],
    topic: 'Konya · Anadolu Selçuklu Başkenti',
    prompt: 'Osmanlı’nın Anadolu Türk birliğini kurarken en uzun süre rekabet ettiği, Türkçe’yi 1277’de resmî devlet dili ilan eden beylik hangisidir?',
    choices: ['Karamanoğulları', 'Germiyanoğulları', 'Aydınoğulları', 'Karesioğulları'],
    correct: 0,
    fact: 'Konya ve Karaman merkezli Karamanoğulları kendilerini Selçuklu varisi görmüş; II. Bayezid döneminde tamamen Osmanlı’ya katılmıştır.',
  },
  {
    id: 'p42-aksehir',
    provinces: [42],
    districts: ['Akşehir', 'Beyşehir'],
    topic: 'Akşehir & Beyşehir · İnce Mizah & Ahşap Sanat',
    prompt: 'Konya’nın Beyşehir ilçesinde 42 ahşap sütunu ve kar kuyulu iklimlendirmesiyle UNESCO Dünya Mirası’na giren Selçuklu camisi hangisidir?',
    choices: ['Eşrefoğlu Camii', 'Alâeddin Camii', 'Sahip Ata Camii', 'Aziziye Camii'],
    correct: 0,
    fact: '1299’da yapılan Eşrefoğlu Camii’nin ortasındaki karlık kuyusu, nemi dengeleyerek ahşap sütunların 700 yıl çürümeden kalmasını sağlamıştır.',
  },
  {
    id: 'p43-kutahya',
    provinces: [43],
    topic: 'Kütahya · Germiyan Mirası & Çini',
    prompt: 'Kütahya ve çevresinin çeyiz ve vasiyet yoluyla barış içinde Osmanlı’ya katılmasını sağlayan Anadolu beyliği hangisidir?',
    choices: ['Germiyanoğulları', 'Eretna Beyliği', 'Dulkadiroğulları', 'Ramazanoğulları'],
    correct: 0,
    fact: 'Germiyan Beyi II. Yakup, topraklarını vasiyetle II. Murad’a bırakmış; Kütahya daha sonra Anadolu Eyaleti’nin paşa sancağı ve çini merkezi olmuştur.',
  },
  {
    id: 'p44-malatya',
    provinces: [44],
    districts: ['Battalgazi', 'Darende'],
    topic: 'Malatya · Battalgazi & Arslantepe',
    prompt: 'Malatya’nın Battalgazi ilçesinde bulunan ve UNESCO Dünya Mirası’na giren, 5500 yıllık kerpiç sarayıyla ilk devlet teşkilatının izlerini taşıyan höyük hangisidir?',
    choices: ['Arslantepe Höyüğü', 'Göbeklitepe', 'Çatalhöyük', 'Alacahöyük'],
    correct: 0,
    fact: 'Eski Malatya (Battalgazi) Ulu Camii ve Darende’deki Somuncu Baba Külliyesi, şehrin Selçuklu’dan Osmanlı’ya uzanan manevi mirasıdır.',
  },
  {
    id: 'p45-manisa',
    provinces: [45],
    districts: ['Salihli', 'Kula'],
    topic: 'Manisa · Şehzadeler Sancağı',
    prompt: 'Fatih Sultan Mehmed, Kanuni Sultan Süleyman ve III. Murad gibi padişahların tahta çıkmadan önce sancak beyliği yaptığı Ege şehri hangisidir?',
    choices: ['Manisa (Saruhan Sancağı)', 'Uşak', 'Aydın', 'Muğla'],
    correct: 0,
    fact: 'Manisa’da ayrıca Kanuni’nin annesi Hafsa Sultan adına yaptırdığı darüşşifada Merkez Efendi tarafından hazırlanan Mesir Macunu geleneği doğmuştur.',
  },
  {
    id: 'p46-elbistan',
    provinces: [46],
    districts: ['Elbistan', 'Afşin'],
    topic: 'Kahramanmaraş · 1515 Turnadağ Zaferi',
    prompt: '1515 Turnadağ Savaşı ile Osmanlı’ya bağlanarak Anadolu Türk birliğini tamamlayan Maraş–Elbistan merkezli beylik hangisidir?',
    choices: ['Dulkadiroğulları', 'Candaroğulları', 'Hamitoğulları', 'Teke Beyliği'],
    correct: 0,
    fact: 'Yavuz Sultan Selim’in Mısır Seferi öncesinde Dulkadiroğulları’nı Osmanlı’ya bağlamasıyla Anadolu’da siyasi birlik kesin olarak sağlandı.',
  },
  {
    id: 'p47-mardin',
    provinces: [47],
    districts: ['Midyat', 'Nusaybin'],
    topic: 'Mardin · Artuklu Taş Mimarisi',
    prompt: 'Sarı kalker taşından teraslı evleri, Zinciriye ve Kasımiye medreseleriyle Mezopotamya ovasına bakan tarihî Osmanlı sancağı hangisidir?',
    choices: ['Mardin', 'Siirt', 'Batman', 'Şırnak'],
    correct: 0,
    fact: '1516’da Osmanlı’ya katılan Mardin ve Midyat, taş oymacılığı, gümüş telkârisi ve yüzyıllık medreseleriyle benzersiz bir kültür mirasıdır.',
  },
  {
    id: 'p48-bodrum',
    provinces: [48],
    districts: ['Bodrum', 'Marmaris'],
    topic: 'Muğla · Menteşe & Bodrum Kalesi',
    prompt: 'Kanuni Sultan Süleyman’ın 1522 Rodos Fethi’nin ardından Sen Jan Şövalyeleri’nden devralarak Osmanlı’ya kattığı kale hangisidir?',
    choices: ['Bodrum Kalesi', 'Çeşme Kalesi', 'Alanya Kalesi', 'Sinop Kalesi'],
    correct: 0,
    fact: 'Muğla’daki Menteşe Beyliği’nin denizci mirasını devralan Osmanlı, Rodos ve Bodrum’un fethiyle Güney Ege’de tam hâkimiyet kurdu.',
  },
  {
    id: 'p49-malazgirt',
    provinces: [49],
    districts: ['Malazgirt'],
    topic: 'Muş · 1071 Malazgirt Zaferi',
    prompt: '26 Ağustos 1071’de Sultan Alparslan’ın Bizans İmparatoru Romen Diyojen’i yenerek Anadolu’nun kapılarını Türklere açtığı Muş ilçesi hangisidir?',
    choices: ['Malazgirt', 'Varto', 'Bulanık', 'Hasköy'],
    correct: 0,
    fact: 'Malazgirt Meydan Muharebesi, Hilal taktiğinin tarihteki en ünlü örneklerinden biri olup Anadolu’nun Türk yurdu olmasının başlangıcıdır.',
  },
  {
    id: 'p50-nevsehir',
    provinces: [50],
    districts: ['Ürgüp', 'Hacıbektaş'],
    topic: 'Nevşehir · Damat İbrahim Paşa & Hacı Bektaş',
    prompt: 'Lale Devri sadrazamı Damat İbrahim Paşa’nın eski Muşkara köyünü imar ederek “Yeni Şehir” anlamında adını verdiği il hangisidir?',
    choices: ['Nevşehir', 'Kırşehir', 'Eskişehir', 'Aksaray'],
    correct: 0,
    fact: 'Nevşehir’in Hacıbektaş ilçesi ise Anadolu maneviyatına ve Yeniçeri Ocağı’nın geleneğine yön veren Hacı Bektaş-ı Veli’nin dergâhına ev sahipliği yapar.',
  },

  // ============================================================
  // 51–60: NİĞDE · ORDU · RİZE · SAKARYA · SAMSUN
  //        SİİRT · SİNOP · SİVAS · TEKİRDAĞ · TOKAT
  // ============================================================
  {
    id: 'p51-nigde',
    provinces: [51],
    districts: ['Bor', 'Ulukışla'],
    topic: 'Niğde · Akmedrese & Hüdavend Hatun',
    prompt: 'Karamanoğulları döneminde inşa edilen ve iki katlı mermer revaklarıyla Anadolu medrese mimarisinde özgün bir yere sahip Niğde eseri hangisidir?',
    choices: ['Akmedrese', 'Karatay Medresesi', 'Gök Medrese', 'Yakutiye Medresesi'],
    correct: 0,
    fact: 'Ulukışla’daki Öküz Mehmed Paşa Kervansarayı ile Niğde Hüdavend Hatun Türbesi, Gülek Boğazı’na uzanan tarihî sefer yolunun duraklarıdır.',
  },
  {
    id: 'p52-ordu',
    provinces: [52],
    districts: ['Ünye', 'Fatsa'],
    topic: 'Ordu · Hacıemiroğulları & Bayramlı',
    prompt: '14. yüzyılda Ordu’da “Bayramlı” adıyla kurulan ve Orta Karadeniz’in Türkleşmesinde öncü rol oynayan beylik hangisidir?',
    choices: ['Hacıemiroğulları', 'Candaroğulları', 'Karesioğulları', 'Germiyanoğulları'],
    correct: 0,
    fact: 'Hacıemiroğulları’nın başkenti Eskipazar (Bayramlı) çevresindeki ordugâh nedeniyle bölge zamanla “Ordu” adını almış, 1461’de Osmanlı’ya katılmıştır.',
  },
  {
    id: 'p53-rize',
    provinces: [53],
    topic: 'Rize · Zil Kale & Karadeniz Serhaddi',
    prompt: 'Rize’de Fırtına Vadisi’nde sarp bir kaya üzerine kurulu olup İpek Yolu’nun dağ kolunu gözeten meşhur orta çağ kalesi hangisidir?',
    choices: ['Zil Kale', 'Mamure Kalesi', 'Sümela', 'Boyabat Kalesi'],
    correct: 0,
    fact: '1461 Trabzon fethinin ardından Osmanlı’ya bağlanan Rize, hem denizci yetiştiren limanları hem de sarp vadi kaleleriyle Doğu Karadeniz’i korudu.',
  },
  {
    id: 'p54-sakarya',
    provinces: [54],
    districts: ['Taraklı', 'Geyve'],
    topic: 'Sakarya · Konur Alp & Justinianus Köprüsü',
    prompt: 'Osman Gazi’nin silah arkadaşlarından olup Sakarya, Akyazı ve Mudurnu çevresinin fethini gerçekleştiren akıncı beyi kimdir?',
    choices: ['Konur Alp', 'Turgut Alp', 'Evrenos Bey', 'Hacı İlbeyi'],
    correct: 0,
    fact: 'Sakarya’daki tarihî Taraklı evleri ile 562 yılında yapılan 12 kemerli Beşköprü (Justinianus Köprüsü), İstanbul–Anadolu yolunun kadim geçişidir.',
  },
  {
    id: 'p55-samsun',
    provinces: [55],
    districts: ['Vezirköprü'],
    topic: 'Samsun · Vezirköprü & Köprülüler',
    prompt: '17. yüzyılda Osmanlı Devleti’ni yeniden toparlayarak “Köprülüler Devri”ni başlatan sadrazam ailesinin yerleşip adını verdiği Samsun ilçesi hangisidir?',
    choices: ['Vezirköprü', 'Bafra', 'Çarşamba', 'Havza'],
    correct: 0,
    fact: 'Köprülü Mehmed Paşa’nın mirasıyla “Vezirköprü” adını alan ilçe, Bedesteni ve Fazıl Ahmed Paşa Kütüphanesi ile ünlüdür.',
  },
  {
    id: 'p56-siirt',
    provinces: [56],
    topic: 'Siirt · Tillo & İbrahim Hakkı',
    prompt: 'Siirt’in Tillo ilçesinde hocası İsmail Fakirullah için kurduğu “Işık Hadisesi” düzeneğiyle ekinoks sabahı güneş ışığını türbeye düşüren Osmanlı âlimi kimdir?',
    choices: ['Erzurumlu İbrahim Hakkı', 'Ali Kuşçu', 'Takiyüddin', 'Katip Çelebi'],
    correct: 0,
    fact: '“Marifetname” adlı ansiklopedik eserin yazarı İbrahim Hakkı’nın 1763’te Tillo’da yaptığı astronomi düzeneği hâlâ 21 Mart ve 23 Eylül’de çalışır.',
  },
  {
    id: 'p57-sinop',
    provinces: [57],
    districts: ['Boyabat'],
    topic: 'Sinop · Karadeniz’in Doğal Tersanesi',
    prompt: 'Kastamonu ve Sinop tersanelerini elinde tutup 1461’de Fatih Sultan Mehmed döneminde barışla Osmanlı’ya katılan Karadeniz beyliği hangisidir?',
    choices: ['Candaroğulları (İsfendiyaroğulları)', 'Dulkadiroğulları', 'Menteşeoğulları', 'Eşrefoğulları'],
    correct: 0,
    fact: 'Karadeniz’in en korunaklı doğal limanı olan Sinop, Osmanlı donanmasının kalyon inşa ettiği en önemli kuzey tersanesi oldu.',
  },
  {
    id: 'p58-divrigi',
    provinces: [58],
    districts: ['Divriği'],
    topic: 'Divriği · Taşa İşlenen Mucize',
    prompt: 'Sivas’ın Divriği ilçesinde Mengücekoğulları tarafından yaptırılan ve binlerce benzersiz taş motifiyle Türkiye’nin ilk UNESCO Dünya Mirası olan eser hangisidir?',
    choices: ['Divriği Ulu Camii ve Darüşşifası', 'Gök Medrese', 'Buruciye Medresesi', 'Çifte Minareli Medrese'],
    correct: 0,
    fact: '1228’de Ahlatlı Hürremşah’ın yonttuğu Divriği Ulu Camii’nde günün belirli saatlerinde kapıda namaz kılan insan silueti oluşur.',
  },
  {
    id: 'p58-sivas',
    provinces: [58],
    topic: 'Sivas · 1271 Medreseler Şehri',
    prompt: '1271 yılında aynı yıl içinde Gök Medrese, Çifte Minareli Medrese ve Buruciye Medresesi’nin inşa edildiği Selçuklu ilim şehri hangisidir?',
    choices: ['Sivas', 'Tokat', 'Yozgat', 'Erzincan'],
    correct: 0,
    fact: 'İpek ve Baharat yollarının kesişimindeki Sivas, hem Anadolu Selçuklularının hem Osmanlı’nın Rum Eyaleti’nin kilit merkezlerinden biriydi.',
  },
  {
    id: 'p59-tekirdag',
    provinces: [59],
    topic: 'Tekirdağ · Rodosçuk & Rüstem Paşa',
    prompt: 'Osmanlı döneminde “Rodosçuk” adıyla İstanbul’un tahıl ve erzak ambarı olan, Mimar Sinan’ın Rüstem Paşa Külliyesi’ne ev sahipliği yapan il hangisidir?',
    choices: ['Tekirdağ', 'Edirne', 'Kırklareli', 'Çanakkale'],
    correct: 0,
    fact: 'Tekirdağ limanı Trakya’dan toplanan buğdayı gemilerle başkente ulaştırmış; Macar özgürlük önderi II. Ferenc Rákóczi de sürgün yıllarını burada geçirmiştir.',
  },
  {
    id: 'p60-niksar',
    provinces: [60],
    districts: ['Niksar', 'Zile'],
    topic: 'Tokat · Danişmendliler & Yağıbasan',
    prompt: 'Tokat’ın Niksar ilçesinde 1157’de Danişmendliler tarafından yaptırılan ve Anadolu’nun bilinen ilk medresesi sayılan yapı hangisidir?',
    choices: ['Yağıbasan Medresesi', 'Cacabey Medresesi', 'Karatay Medresesi', 'Sahn-ı Seman'],
    correct: 0,
    fact: 'Danişmend Gazi’nin başkenti Niksar ve Osmanlı döneminin ticaret durağı Tokat Taşhan, Yeşilırmak havzasının kadim kültür merkezleridir.',
  },

  // ============================================================
  // 61–70: TRABZON · TUNCELİ · ŞANLIURFA · UŞAK · VAN
  //        YOZGAT · ZONGULDAK · AKSARAY · BAYBURT · KARAMAN
  // ============================================================
  {
    id: 'p61-trabzon',
    provinces: [61],
    districts: ['Akçaabat', 'Sürmene'],
    topic: 'Trabzon · 1461 Karadeniz Fethi',
    prompt: '1461 yılında zorlu Zigana geçitlerini aşarak Trabzon Rum İmparatorluğu’na son veren ve Doğu Karadeniz’i Osmanlı’ya katan padişah kimdir?',
    choices: ['Fatih Sultan Mehmed', 'Orhan Gazi', 'Yıldırım Bayezid', 'III. Selim'],
    correct: 0,
    fact: 'Trabzon daha sonra Yavuz Sultan Selim’in uzun yıllar sancak beyliği yaptığı, Kanuni Sultan Süleyman’ın ise doğduğu şehir oldu.',
  },
  {
    id: 'p62-tunceli',
    provinces: [62],
    districts: ['Pertek', 'Çemişgezek'],
    topic: 'Tunceli · Pertek & Çemişgezek',
    prompt: 'Tunceli’nin Pertek ilçesinde Keban Baraj Gölü suları altında kalmaması için 1970’lerde tek tek taşları numaralanıp yukarı taşınan Osmanlı eseri hangisidir?',
    choices: ['Baysungur ve Çelebi Ağa Camileri', 'İshak Paşa Sarayı', 'Malabadi Köprüsü', 'Çifte Minareli Medrese'],
    correct: 0,
    fact: '16. yüzyılda yapılan Pertek camileri ile Çemişgezek’teki Uzun Hasan Türbesi, bölgenin Osmanlı ve Akkoyunlu mirasını yaşatır.',
  },
  {
    id: 'p63-harran',
    provinces: [63],
    districts: ['Harran', 'Birecik'],
    topic: 'Şanlıurfa · Harran Bilim Merkezi',
    prompt: 'Şanlıurfa’nın Harran ilçesinde yer alan, Orta Çağ’da astronomi, tıp ve matematik çevirileriyle dünyaca ünlenen kadim ilim kurumu hangisidir?',
    choices: ['Harran Medresesi (Okulu)', 'Nizamiye Medresesi', 'Enderun Mektebi', 'Kurtuba Medresesi'],
    correct: 0,
    fact: 'Harran’da yetişen El-Battani’nin güneş yılı hesaplamaları Avrupa astronomisini yüzyıllarca etkiledi; Birecik ise Fırat’taki Osmanlı nehir tersanesiydi.',
  },
  {
    id: 'p64-usak',
    provinces: [64],
    topic: 'Uşak · Saray Halıları',
    prompt: '16. ve 17. yüzyıllarda madalyonlu ve yıldızlı desenleriyle Avrupa saraylarına ve Rönesans tablolarına kadar giren ünlü Osmanlı el sanatı hangi ile aittir?',
    choices: ['Uşak Halısı', 'İznik Çinisi', 'Beykoz Camı', 'Oltu Tespihi'],
    correct: 0,
    fact: 'Uşak halıları o kadar meşhurdu ki Hans Holbein ve Lorenzo Lotto gibi Avrupalı ressamlar tablolarında bu halıları resmetmiştir.',
  },
  {
    id: 'p65-caldiran',
    provinces: [65],
    districts: ['Çaldıran', 'Gevaş'],
    topic: 'Van · 1514 Çaldıran Seferi',
    prompt: '1514 yılında Van’ın Çaldıran Ovası’nda Safevi ordusuna karşı zafer kazanarak Doğu Anadolu’yu Osmanlı sınırlarına katan padişah kimdir?',
    choices: ['Yavuz Sultan Selim', 'II. Murad', 'I. Ahmed', 'III. Murad'],
    correct: 0,
    fact: 'Çaldıran Zaferi’nde Osmanlı’nın zincirle bağlı top arabaları ve tüfekli yeniçeri ateşi savaşın kaderini belirledi; Van Kalesi doğu serhaddinin kalesi oldu.',
  },
  {
    id: 'p66-yozgat',
    provinces: [66],
    topic: 'Yozgat · Çapanoğlu Mirası',
    prompt: '18. yüzyılda Yozgat’ı imar ederek şehre kendi adını taşıyan barok üsluplu görkemli bir cami ve saat kulesi çevresi kazandıran Osmanlı ayan ailesi hangisidir?',
    choices: ['Çapanoğulları', 'Karaosmanoğulları', 'Tuzcuoğulları', 'Caniklizadeler'],
    correct: 0,
    fact: 'Bozok Sancağı’nın merkezi olan Yozgat’taki 1779 tarihli Çapanoğlu Camii, Anadolu’da Osmanlı barok sanatının en seçkin örneklerindendir.',
  },
  {
    id: 'p67-zonguldak',
    provinces: [67],
    districts: ['Ereğli'],
    topic: 'Zonguldak · Taşkömürü & Uzun Mehmet',
    prompt: '1829 yılında II. Mahmud’un çağrısı üzerine Karadeniz Ereğli’de taşkömürünü bularak Osmanlı buharlı donanmasının yakıt sorununu çözen deniz eri kimdir?',
    choices: ['Uzun Mehmet', 'Hezarfen Ahmed Çelebi', 'Lagari Hasan', 'Seydi Ali Reis'],
    correct: 0,
    fact: 'Uzun Mehmet’in Ereğli-Zonguldak havzasında bulduğu taşkömürü, Osmanlı’nın buharlı gemileri ve sanayi tesisleri için stratejik kaynak oldu.',
  },
  {
    id: 'p68-sultanhani',
    provinces: [68],
    districts: ['Sultanhanı'],
    topic: 'Aksaray · Anadolu’nun En Büyük Kervansarayı',
    prompt: '1229’da I. Alâeddin Keykubad tarafından Aksaray–Konya İpek Yolu üzerinde yaptırılan Anadolu’nun en büyük Selçuklu kervansarayı hangisidir?',
    choices: ['Sultanhanı', 'Koza Han', 'Suluhan', 'Taşhan'],
    correct: 0,
    fact: 'Tüccarların can ve mal güvenliğini devlet garantisi altına alan Sultanhanı, üç gün boyunca tüm yolcuları ücretsiz ağırlardı.',
  },
  {
    id: 'p69-bayburt',
    provinces: [69],
    topic: 'Bayburt · Dede Korkut & Çinimaçin Kalesi',
    prompt: 'Çoruh Nehri kıyısındaki görkemli kalesi ve Oğuz Türklerinin bilge ozanı Dede Korkut’un makamı ile anılan Doğu Karadeniz ili hangisidir?',
    choices: ['Bayburt', 'Gümüşhane', 'Rize', 'Artvin'],
    correct: 0,
    fact: 'Evliya Çelebi’nin “Çinimaçin Kalesi” diye övdüğü Bayburt Kalesi, İpek Yolu’nun Trabzon–Erzurum hattındaki stratejik kilidiydi.',
  },
  {
    id: 'p70-karaman',
    provinces: [70],
    districts: ['Ermenek'],
    topic: 'Karaman · 1277 Türkçe Fermanı',
    prompt: '13 Mayıs 1277’de “Bugünden sonra divanda, dergâhta ve meydanda Türkçeden başka dil kullanılmayacaktır” fermanını ilan eden hükümdar kimdir?',
    choices: ['Karamanoğlu Mehmed Bey', 'Osman Gazi', 'Alâeddin Keykubad', 'Germiyanoğlu Yakup Bey'],
    correct: 0,
    fact: 'Karaman (Larende), hem Türkçe’nin devlet dili oluşunun hem de Ermenek’teki Tol Medrese gibi Karamanoğlu eserlerinin merkezidir.',
  },

  // ============================================================
  // 71–81: KIRIKKALE · BATMAN · ŞIRNAK · BARTIN · ARDAHAN
  //        IĞDIR · YALOVA · KARABÜK · KİLİS · OSMANİYE · DÜZCE
  // ============================================================
  {
    id: 'p71-kirikkale',
    provinces: [71],
    topic: 'Kırıkkale · Çeşnigir Köprüsü',
    prompt: 'Kırıkkale’de Kızılırmak üzerinde kurulu olup Timur’un ve Yavuz Sultan Selim’in ordularının geçtiği, Mimar Sinan’ın da onardığı tarihî köprü hangisidir?',
    choices: ['Çeşnigir Köprüsü', 'Malabadi Köprüsü', 'Uzunköprü', 'Cendere Köprüsü'],
    correct: 0,
    fact: '13. yüzyıl Selçuklu eseri Çeşnigir Köprüsü, Mısır Seferi sırasında Osmanlı ordusunun Kızılırmak’ı aşması için yeniden tahkim edilmiştir.',
  },
  {
    id: 'p72-hasankeyf',
    provinces: [72],
    districts: ['Hasankeyf'],
    topic: 'Batman · Hasankeyf & Zeynel Bey',
    prompt: 'Batman’ın Hasankeyf ilçesinde Dicle kıyısındaki tarihî yerleşimden kurtarılarak tek parça hâlinde yeni kültürel parka taşınan Akkoyunlu türbesi hangisidir?',
    choices: ['Zeynel Bey Türbesi', 'Hüdavend Hatun Türbesi', 'Yeşil Türbe', 'Döner Kümbet'],
    correct: 0,
    fact: 'Otlukbeli Savaşı’nda hayatını kaybeden Akkoyunlu şehzadesi Zeynel Bey’in türbesi, turkuaz çinili silindirik mimarisiyle Anadolu’da tektir.',
  },
  {
    id: 'p73-cizre',
    provinces: [73],
    districts: ['Cizre'],
    topic: 'Şırnak · Cizre & Kırmızı Medrese',
    prompt: 'Şırnak’ın Cizre ilçesinde yer alan, şair Melayê Cizîrî’nin ders verdiği ve kızıl tuğla mimarisiyle tanınan tarihî ilim merkezi hangisidir?',
    choices: ['Kırmızı Medrese (Medresa Sor)', 'Buruciye Medresesi', 'Yakutiye Medresesi', 'Zinciriye Medresesi'],
    correct: 0,
    fact: 'Dicle kıyısındaki Cizre, hem El-Cezeri’nin memleketi hem de yüzyıllarca Mezopotamya ticaretinin geçiş noktası olmuştur.',
  },
  {
    id: 'p74-amasra',
    provinces: [74],
    districts: ['Amasra'],
    topic: 'Bartın · Amasra & Çeşm-i Cihan',
    prompt: '1460’ta Fatih Sultan Mehmed’in tepeden bakıp “Lala, Lala! Çeşm-i Cihan (dünyanın gözü) bu mu ola?” diyerek fethettiği Bartın ilçesi hangisidir?',
    choices: ['Amasra', 'Kurucaşile', 'Ulus', 'İnebolu'],
    correct: 0,
    fact: 'Cenevizlilerin Karadeniz’deki kalesi Amasra, 1460’ta tek bir damla kan dökülmeden Osmanlı hâkimiyetine geçti.',
  },
  {
    id: 'p75-ardahan',
    provinces: [75],
    districts: ['Çıldır'],
    topic: 'Ardahan · Şeytan Kalesi & Çıldır',
    prompt: '1578 Çıldır Zaferi sonrası Osmanlı’nın Kafkasya sınırını koruyan Çıldır Eyaleti’ne merkezlik yapan ve sarp kayalıktaki Şeytan Kalesi’ni barındıran il hangisidir?',
    choices: ['Ardahan', 'Iğdır', 'Artvin', 'Bayburt'],
    correct: 0,
    fact: 'Lala Mustafa Paşa’nın 1578’de kazandığı Çıldır Zaferi ile Ardahan ve çevresi Kafkasya kapısındaki stratejik serhat eyaletine dönüştü.',
  },
  {
    id: 'p76-igdir',
    provinces: [76],
    topic: 'Iğdır · İpek Yolu & Harmandöven Kervansarayı',
    prompt: 'Ağrı Dağı’nın eteklerinde İpek Yolu kervanlarını ağırlayan Selçuklu eseri Ejder (Harmandöven) Kervansarayı hangi doğu ilimizdedir?',
    choices: ['Iğdır', 'Kars', 'Van', 'Hakkâri'],
    correct: 0,
    fact: 'Aras Vadisi’ndeki Iğdır Ovası, tarih boyunca Kafkasya ve İran kervanlarının Anadolu’ya girişindeki bereketli mola noktasıydı.',
  },
  {
    id: 'p77-yalova',
    provinces: [77],
    topic: 'Yalova · 1302 Bapheus & İlk Kâğıt Fabrikası',
    prompt: 'Lale Devri’nde İbrahim Müteferrika’nın Osmanlı’da kurduğu ilk matbaaya kâğıt üretmek üzere 1745’te ilk yerli kâğıt fabrikası nerede açıldı?',
    choices: ['Yalova (Yalakabad)', 'Bursa', 'Edirne', 'İzmir'],
    correct: 0,
    fact: 'Yalova’daki Yalakabad Kâğıthanesi Osmanlı yayıncılığına güç kattı; bölge ayrıca Osman Gazi’nin 1302 Koyunhisar (Bapheus) zaferinin hemen yanındadır.',
  },
  {
    id: 'p78-safranbolu',
    provinces: [78],
    districts: ['Safranbolu'],
    topic: 'Karabük · Safranbolu Evleri & Cinci Han',
    prompt: 'Karabük’ün UNESCO Dünya Mirası ilçesi Safranbolu’nun adını aldığı ve Osmanlı döneminde boyadan tıbba kadar ihraç edilen kıymetli bitki hangisidir?',
    choices: ['Safran', 'Ihlamur', 'Defne', 'Lavanta'],
    correct: 0,
    fact: 'Osmanlı sivil mimarisini en saf hâliyle koruyan Safranbolu, 17. yüzyıldan kalma Cinci Hanı ve lonca çarşısıyla canlı bir tarih müzesidir.',
  },
  {
    id: 'p79-kilis',
    provinces: [79],
    topic: 'Kilis · Canpolat Bey & Mercidabık',
    prompt: '1516 Mercidabık Zaferi’nin hemen ardından Osmanlı’ya katılan ve Canpolat Paşa (Tekke) Camii gibi 16. yüzyıl eserleriyle tanınan sınır ilimiz hangisidir?',
    choices: ['Kilis', 'Osmaniye', 'Adıyaman', 'Kırıkkale'],
    correct: 0,
    fact: 'Halep ile Anadolu arasındaki ticaret köprüsü olan Kilis, Osmanlı döneminde zeytinyağı sabunları, hanları ve medreseleriyle öne çıktı.',
  },
  {
    id: 'p80-osmaniye',
    provinces: [80],
    districts: ['Kadirli'],
    topic: 'Osmaniye · Karatepe & Çift Dilli Yazıt',
    prompt: 'Osmaniye’nin Kadirli ilçesinde bulunan ve Fenike alfabesiyle birlikte yazılarak Anadolu hiyerogliflerinin çözülmesini sağlayan açık hava müzesi hangisidir?',
    choices: ['Karatepe-Aslantaş', 'Göbeklitepe', 'Hattuşaş', 'Efes'],
    correct: 0,
    fact: 'Amanos geçitlerini tutan Toprakkale ve Kastabala kaleleriyle Osmaniye, Çukurova’dan Suriye’ye uzanan tarihî sefer yolunun kapısıdır.',
  },
  {
    id: 'p81-duzce',
    provinces: [81],
    topic: 'Düzce · Konuralp & Prusias ad Hypium',
    prompt: 'Orhan Gazi döneminde fethedilerek fatihinin adını taşıyan Konuralp beldesini ve antik Roma tiyatrosunu barındıran Batı Karadeniz ili hangisidir?',
    choices: ['Düzce', 'Bolu', 'Zonguldak', 'Bartın'],
    correct: 0,
    fact: 'Konur Alp’in fethettiği Düzce Ovası, İstanbul’a uzanan kereste ve iaşe yollarının önemli duraklarından biri olmuştur.',
  },

  // ============================================================
  // GENEL OSMANLI & ANADOLU BİLGİ HAVUZU
  // (Ordu, Donanma, Bilim, Devlet, Mimari, Ekonomi, Kültür, Savaşlar)
  // ============================================================
  {
    id: 'gen-yeniceri',
    topic: 'Osmanlı Ordusu · Kapıkulu',
    prompt: 'Avrupa’nın ilk daimî ve profesyonel piyade ordusu sayılan Yeniçeri Ocağı hangi padişah döneminde kurulmuştur?',
    choices: ['I. Murad', 'Osman Gazi', 'III. Selim', 'II. Mahmud'],
    correct: 0,
    fact: 'I. Murad döneminde Pençik ve ardından Devşirme usulüyle kurulan Yeniçeri Ocağı, barışta bile sürekli talim yapan düzenli bir orduydu.',
  },
  {
    id: 'gen-timar',
    topic: 'Osmanlı Ekonomisi & Ordusu',
    prompt: 'Devlet hazinesinden nakit çıkmadan tarım üretimini artıran ve her an savaşa hazır atlı birlik (Cebelü) besleyen toprak sisteminin adı nedir?',
    choices: ['Tımar (Dirlik) Sistemi', 'İltizam Sistemi', 'Malikâne Sistemi', 'Gedik Sistemi'],
    correct: 0,
    fact: 'Tımarlı Sipahiler, hem taşrada güvenliği ve tarımın sürekliliğini sağlar hem de sefer çağrısında sancaklarının altında orduya katılırdı.',
  },
  {
    id: 'gen-lagimci',
    topic: 'Kuşatma Sanatı · Lağımcılar',
    prompt: 'Kale kuşatmalarında düşman surlarının altından tünel kazarak barutla tabyaları çökerten uzman Osmanlı birliği hangisidir?',
    choices: ['Lağımcı Ocağı', 'Bostancı Ocağı', 'Deliler Bölüğü', 'Azap Ocağı'],
    correct: 0,
    fact: 'Lağımcılar aynı zamanda kendi kaleleri kuşatıldığında düşmanın kazdığı tünelleri ses dinleyerek tespit edip karşı tünel açardı.',
  },
  {
    id: 'gen-preveze',
    topic: 'Denizcilik · 1538 Preveze',
    prompt: '1538 Preveze Deniz Zaferi’nde Andrea Doria komutasındaki dev Haçlı donanmasını yenerek Akdeniz’de Türk üstünlüğünü kuran Kaptan-ı Derya kimdir?',
    choices: ['Barbaros Hayreddin Paşa', 'Seydi Ali Reis', 'Kemal Reis', 'Piyale Paşa'],
    correct: 0,
    fact: '28 Eylül 1538 Preveze Zaferi’nin yıl dönümü, günümüzde hâlâ Türk Deniz Kuvvetleri Günü olarak kutlanmaktadır.',
  },
  {
    id: 'gen-hilal',
    topic: 'Savaş Sanatı · Hilal Taktiği',
    prompt: 'Düşman ordusunu sahte geri çekilmeyle merkeze alıp kanatlardan kuşatarak imha eden geleneksel Türk savaş düzeninin adı nedir?',
    choices: ['Turan (Hilal) Taktiği', 'Falanks Düzeni', 'Kare Diziliş', 'Kama Yürüyüşü'],
    correct: 0,
    fact: 'Malazgirt’te Alparslan’ın, Mohaç’ta Kanuni Sultan Süleyman’ın ustalıkla uyguladığı Hilal taktiği sayısız büyük zafer kazandırdı.',
  },
  {
    id: 'gen-akinci',
    topic: 'Osmanlı Ordusu · Akıncılar',
    prompt: 'Sınır boylarında istihbarat toplayan, düşman ikmal hatlarını kesen ve ana ordudan günlerce önce ilerleyen hafif süvari birliği hangisidir?',
    choices: ['Akıncılar', 'Cebeciler', 'Mehterler', 'Ulufeciler'],
    correct: 0,
    fact: 'Malkoçoğulları, Mihaloğulları ve Evrenosoğulları gibi akıncı aileleri Rumeli fetihlerinde öncü kuvvet olarak ün saldı.',
  },
  {
    id: 'gen-divan',
    topic: 'Devlet Yönetimi · Divan-ı Hümayun',
    prompt: 'Osmanlı Devleti’nde savaş, barış, maliye ve halkın şikâyetlerinin görüşülüp karara bağlandığı en yüksek yönetim ve yargı kurulu hangisidir?',
    choices: ['Divan-ı Hümayun', 'Lonca Meclisi', 'Meşveret Odası', 'Ahi Heyeti'],
    correct: 0,
    fact: 'Fatih döneminden itibaren Sadrazam başkanlığında toplanan Divan’ı padişahlar “Kasr-ı Adl” penceresinden takip ederdi.',
  },
  {
    id: 'gen-mehter',
    topic: 'Askerî Kültür · Mehterhane',
    prompt: 'Kös, davul, zurna ve nekkare sesleriyle hem ordunun moralini yükselten hem de savaş meydanında emir ileten dünyanın en eski askerî bandosu hangisidir?',
    choices: ['Mehter Takımı', 'Fasıl Heyeti', 'Sazende Bölüğü', 'Nöbetçi Kolu'],
    correct: 0,
    fact: 'Hücum, yürüyüş ve mola komutları belirli mehter ezgileriyle uzak birliklere kadar ulaştırılırdı.',
  },
  {
    id: 'gen-piri',
    topic: 'Osmanlı Bilimi · Kartografya',
    prompt: '1513’te Amerika kıtasının kıyılarını da gösteren dünya haritasını çizen ve Akdeniz rehberi “Kitab-ı Bahriye”yi yazan denizci kimdir?',
    choices: ['Piri Reis', 'Turgut Reis', 'Oruç Reis', 'Murat Reis'],
    correct: 0,
    fact: 'Gelibolu’da hazırladığı haritasını 1517’de Mısır’da Yavuz Sultan Selim’e sunan Piri Reis, dünya haritacılık tarihinin zirvelerindendir.',
  },
  {
    id: 'gen-cebeci',
    topic: 'Lojistik · Cebeci Ocağı',
    prompt: 'Osmanlı ordusunda kılıç, tüfek, zırh, ok ve barutun üretimi, bakımı ve cepheye taşınmasından sorumlu askerî ocak hangisidir?',
    choices: ['Cebeci Ocağı', 'Saka Ocağı', 'Müsellem Ocağı', 'Yaya Ocağı'],
    correct: 0,
    fact: 'Cebeciler, barış zamanında silahları Cebehane’de bakımlı tutar, sefer zamanı cephane arabalarıyla orduya dağıtırdı.',
  },
  {
    id: 'gen-humbara',
    topic: 'Kuşatma Silahları · Humbaracılar',
    prompt: 'Osmanlı ordusunda havan topu ve demir el bombası (humbara) döküp özellikle kale içi hedeflere yüksek açılı atış yapan uzman sınıf hangisidir?',
    choices: ['Humbaracı Ocağı', 'Silahtar Bölüğü', 'Garipler Bölüğü', 'Azap Ocağı'],
    correct: 0,
    fact: '18. yüzyılda Humbaracı Ahmed Paşa’nın ıslahatlarıyla hendese ve topçuluk bilimi bu ocakta sistemleştirildi.',
  },
  {
    id: 'gen-mohac',
    topic: 'Büyük Zaferler · 1526 Mohaç',
    prompt: 'Kanuni Sultan Süleyman’ın 1526 yılında yaklaşık iki saat gibi rekor bir sürede kazanıp Orta Avrupa’nın kapılarını açtığı savaş hangisidir?',
    choices: ['Mohaç Meydan Muharebesi', 'Niğbolu Savaşı', 'Varna Savaşı', 'Çirmen Savaşı'],
    correct: 0,
    fact: 'Zincirlenmiş sahra topları ve Hilal taktiğinin kusursuz uyumuyla kazanılan Mohaç, dünya askerî tarihinin en hızlı meydan savaşlarındandır.',
  },
  {
    id: 'gen-ali-kuscu',
    topic: 'Osmanlı Bilimi · Astronomi',
    prompt: 'Semerkand’dan Fatih Sultan Mehmed’in davetiyle İstanbul’a gelip Ayasofya ve Sahn-ı Seman medreselerinde matematik ve astronomi dersi veren bilgin kimdir?',
    choices: ['Ali Kuşçu', 'Takiyüddin', 'Evliya Çelebi', 'Naima'],
    correct: 0,
    fact: 'Uluğ Bey’in öğrencisi Ali Kuşçu, İstanbul’un enlem ve boylamını yeniden hesaplayarak Osmanlı medrese müfredatına pozitif bilimleri yerleştirdi.',
  },
  {
    id: 'gen-takiyuddin',
    topic: 'Osmanlı Bilimi · Rasathane',
    prompt: '1577’de İstanbul Tophane sırtlarında dönemin en gelişmiş gözlemevini (rasathane) kuran ve mekanik saatler tasarlayan Osmanlı astronomu kimdir?',
    choices: ['Takiyüddin Mehmed', 'Matrakçı Nasuh', 'Hezarfen Ahmed', 'Katip Çelebi'],
    correct: 0,
    fact: 'Takiyüddin, astronomik gözlemlerde saniye hassasiyetini ölçen mekanik saatler ve buhar türbini öncüsü düzenekler geliştirdi.',
  },
  {
    id: 'gen-evliya',
    topic: 'Osmanlı Kültürü · Seyahatname',
    prompt: 'Elli yılı aşkın süre Osmanlı coğrafyasını ve komşu ülkeleri gezerek 10 ciltlik “Seyahatname”yi kaleme alan ünlü gezgin kimdir?',
    choices: ['Evliya Çelebi', 'Katip Çelebi', 'Seydi Ali Reis', 'Peçevi İbrahim'],
    correct: 0,
    fact: '17. yüzyıl şehirlerinin kalelerinden yemeklerine, lehçelerinden esnafına kadar en zengin görgü tanıklığını Evliya Çelebi bırakmıştır.',
  },
  {
    id: 'gen-katip-celebi',
    topic: 'Osmanlı Bilimi · Coğrafya & Bibliyografya',
    prompt: '“Cihannüma” adlı dünya coğrafyası eserini ve 15 bine yakın kitabı tanıtan “Keşfü’z-Zünun”u yazan büyük Osmanlı bilgini kimdir?',
    choices: ['Katip Çelebi (Hacı Halife)', 'Naima Efendi', 'İdris-i Bitlisi', 'Ahmet Cevdet Paşa'],
    correct: 0,
    fact: 'Batı ve Doğu kaynaklarını karşılaştırarak yazan Katip Çelebi, Avrupa’da “Hacı Halife” adıyla tanınan evrensel bir ansiklopedistti.',
  },
  {
    id: 'gen-sabuncuoglu',
    topic: 'Osmanlı Tıbbı · İlk Resimli Cerrahi',
    prompt: '15. yüzyılda Amasya Darüşşifası’nda çalışıp ameliyat tekniklerini minyatürlerle çizdiği “Cerrahiyyetü’l-Haniyye”yi Fatih’e sunan hekim kimdir?',
    choices: ['Sabuncuoğlu Şerefeddin', 'Akşemseddin', 'Ahi Çelebi', 'Hekimbaşı Mustafa'],
    correct: 0,
    fact: 'Türkçe yazılan bu eser, İslam ve Osmanlı tıp tarihinde cerrahi aletleri ve ameliyat sahnelerini renkli resimlerle gösteren ilk kitaptır.',
  },
  {
    id: 'gen-matrakci',
    topic: 'Osmanlı Sanatı · Minyatür & Matrak',
    prompt: 'Kanuni’nin sefer güzergâhlarındaki şehirleri kuş bakışı harita titizliğiyle resimleyen ve “matrak” adlı savaş talim oyununu geliştiren çok yönlü bilgin kimdir?',
    choices: ['Matrakçı Nasuh', 'Nakkaş Osman', 'Levni', 'Mimar Hayreddin'],
    correct: 0,
    fact: 'Matrakçı Nasuh’un “Beyan-ı Menazil-i Sefer-i Irakeyn” eserindeki İstanbul, Kayseri ve Diyarbakır çizimleri tarihî belge niteliğindedir.',
  },
  {
    id: 'gen-hezarfen',
    topic: 'Osmanlı’da Havacılık · 17. Yüzyıl',
    prompt: 'IV. Murad döneminde Galata Kulesi’nden kendi yaptığı kanatlarla rüzgârı kullanarak Üsküdar Doğancılar’a süzüldüğü rivayet edilen mucit kimdir?',
    choices: ['Hezarfen Ahmed Çelebi', 'Lagari Hasan Çelebi', 'Vecihi Hürkuş', 'Takiyüddin'],
    correct: 0,
    fact: 'Aynı dönemde Lagari Hasan Çelebi’nin de barutlu bir roket düzeneğiyle Sarayburnu’ndan havalanıp denize indiği Evliya Çelebi tarafından aktarılır.',
  },
  {
    id: 'gen-enderun',
    topic: 'Devlet Eğitimi · Enderun',
    prompt: 'Topkapı Sarayı’nın içinde yetenekli gençlerin devlet adamı, komutan ve sanatçı olarak yetiştirildiği yüksek saray okulunun adı nedir?',
    choices: ['Enderun Mektebi', 'Sahn-ı Seman', 'Darülfünun', 'Rüştiye'],
    correct: 0,
    fact: 'Enderun’da sadece liyakat esastı; Sokullu Mehmed Paşa gibi pek çok büyük sadrazam ve komutan bu okuldan yetişti.',
  },
  {
    id: 'gen-vakif',
    topic: 'Osmanlı Toplum Düzeni · Vakıf',
    prompt: 'Hastane, köprü, kervansaray, imarethane ve hatta göçmen kuşların bakımı gibi kamu hizmetlerinin devlete yük olmadan sürdürüldüğü kurum hangisidir?',
    choices: ['Vakıf Sistemi', 'İltizam Sistemi', 'Cizye Sistemi', 'Öşür Sistemi'],
    correct: 0,
    fact: 'Osmanlı’ya “Vakıf Medeniyeti” denmesinin sebebi, eğitimden sağlığa şehir hizmetlerinin hayır vakıflarıyla kalıcı kılınmasıdır.',
  },
  {
    id: 'gen-lonca',
    topic: 'Osmanlı Esnafı · Lonca & Narh',
    prompt: 'Osmanlı çarşılarında malın kalitesini denetleyen, tüketiciyi korumak için tavan fiyat (narh) belirleyen ve usta-çırak yetiştiren esnaf örgütü hangisidir?',
    choices: ['Lonca Teşkilatı', 'Subaşı Bölüğü', 'Kapıkulu Ocağı', 'Menzil Teşkilatı'],
    correct: 0,
    fact: 'Loncalar haksız rekabeti ve kalitesiz üretimi önler; bir esnafın dükkan açabilmesi için “gedik” (ustalık ruhsatı) alması gerekirdi.',
  },
  {
    id: 'gen-menzil',
    topic: 'Haberleşme · Menzil & Ulak',
    prompt: 'Osmanlı’da devlet fermanlarını ve savaş haberlerini yollardaki taze at istasyonlarında at değiştirerek rekor hızla ulaştıran ulak teşkilatı hangisidir?',
    choices: ['Menzil Teşkilatı', 'Cebeci Teşkilatı', 'Derbent Teşkilatı', 'Kapan Teşkilatı'],
    correct: 0,
    fact: 'Menzilhaneler sayesinde İstanbul’dan Belgrad veya Erzurum’a acil savaş haberleri birkaç gün içinde ulaştırılabiliyordu.',
  },
  {
    id: 'gen-derbent',
    topic: 'Yol Güvenliği · Derbentçiler',
    prompt: 'Osmanlı’da dağ geçitlerinin, köprülerin ve kervan yollarının güvenliğini sağlayıp bunun karşılığında bazı vergilerden muaf tutulan görevliler kimlerdir?',
    choices: ['Derbentçiler', 'Martoloslar', 'Voynuklar', 'Yörükler'],
    correct: 0,
    fact: 'Derbent teşkilatı sayesinde Anadolu ve Rumeli’nin en sarp geçitlerinde ticaret kervanları ve yolcular güven içinde seyahat ederdi.',
  },
  {
    id: 'gen-nigbolu',
    topic: 'Büyük Zaferler · 1396 Niğbolu',
    prompt: '1396 Niğbolu Savaşı’nda Avrupa’nın en büyük Haçlı ordularından birini yenerek “Sultan-ı İklim-i Rum” unvanını alan padişah kimdir?',
    choices: ['Yıldırım Bayezid', 'I. Murad', 'II. Murad', 'Orhan Gazi'],
    correct: 0,
    fact: 'Niğbolu Zaferi ile Bulgaristan tamamen Osmanlı’ya bağlandı ve İstanbul’un fethine kadar Balkanlar’da Osmanlı üstünlüğü pekişti.',
  },
  {
    id: 'gen-varna',
    topic: 'Büyük Zaferler · 1444 Varna',
    prompt: '1444 yılında Haçlı ittifakını Karadeniz kıyısında ağır bir yenilgiye uğratıp Balkanlar’ın Türk yurdu olduğunu kesinleştiren savaş hangisidir?',
    choices: ['Varna Savaşı', 'Çirmen Savaşı', 'Sırpsındığı Savaşı', 'Ridaniye Savaşı'],
    correct: 0,
    fact: 'II. Murad’ın komutasındaki Varna ve ardından 1448 II. Kosova zaferleri, Bizans’ın Avrupa’dan yardım umudunu tamamen söndürdü.',
  },
  {
    id: 'gen-ridaniye',
    topic: 'Mısır Seferi · 1516–1517',
    prompt: 'Yavuz Sultan Selim’in Sina Çölü’nü sadece 13 günde geçip Memlük Devleti’ne son verdiği ve Baharat Yolu’nu Osmanlı’ya kattığı savaş hangisidir?',
    choices: ['Ridaniye Savaşı', 'Otlukbeli Savaşı', 'Çaldıran Savaşı', 'Mohaç Savaşı'],
    correct: 0,
    fact: '1516 Mercidabık ve 1517 Ridaniye zaferleriyle Suriye, Filistin, Mısır ve Hicaz Osmanlı yönetimine girdi, Kutsal Emanetler İstanbul’a taşındı.',
  },
  {
    id: 'gen-kanije',
    topic: 'Kale Savunması · 1601 Kanije',
    prompt: '1601’de kendisinden kat kat kalabalık kuşatma ordusuna karşı akılcı hileler ve gece baskınlarıyla Kanije Kalesi’ni destansı biçimde savunan komutan kimdir?',
    choices: ['Tiryaki Hasan Paşa', 'Sokullu Mehmed Paşa', 'Lala Mustafa Paşa', 'Barbaros Hayreddin Paşa'],
    correct: 0,
    fact: 'Tiryaki Hasan Paşa, kış bastırırken yaptığı ani huruç harekâtıyla kuşatma ordusunu tüm toplarını bırakarak geri çekilmeye zorladı.',
  },
  {
    id: 'gen-inebahti',
    topic: 'Denizcilik · 1571 Kıbrıs & İnebahtı',
    prompt: '1571 İnebahtı’da donanma zarar görünce “Siz bizim sakalımızı tıraş ettiniz, biz Kıbrıs’ı alarak kolunuzu kestik” diyerek bir kışta yeni donanma kurduran sadrazam kimdir?',
    choices: ['Sokullu Mehmed Paşa', 'Köprülü Fazıl Ahmed Paşa', 'Çandarlı Halil Paşa', 'Gedik Ahmed Paşa'],
    correct: 0,
    fact: 'Osmanlı tersaneleri ve Kılıç Ali Paşa’nın üstün gayretiyle sadece altı ayda 150’den fazla yeni gemi denize indirilerek Akdeniz hâkimiyeti korundu.',
  },
  {
    id: 'gen-seydi-ali',
    topic: 'Denizcilik · Hint Okyanusu',
    prompt: 'Hint Deniz Seferi dönüşü fırtınalardan kurtulup Hindistan’dan karayoluyla İstanbul’a dönerek “Mir’atü’l-Memalik” (Ülkelerin Aynası) eserini yazan amiral kimdir?',
    choices: ['Seydi Ali Reis', 'Piri Reis', 'Kılıç Ali Paşa', 'Turgut Reis'],
    correct: 0,
    fact: 'Hem astronom hem denizci olan Seydi Ali Reis, “Kitabü’l-Muhit” adlı eseriyle Hint Okyanusu navigasyon bilimini kaleme aldı.',
  },
  {
    id: 'gen-mimar-sinan-uc',
    topic: 'Osmanlı Mimarisi · Mimar Sinan',
    prompt: 'Mimar Sinan’ın sırasıyla “çıraklık, kalfalık ve ustalık eserlerim” diye tanımladığı üç büyük cami hangi seçenekte doğru verilmiştir?',
    choices: ['Şehzade – Süleymaniye – Selimiye', 'Fatih – Sultanahmet – Yeni Cami', 'Bayezid – Mihrimah – Rüstem Paşa', 'Eyüp – Nuruosmaniye – Laleli'],
    correct: 0,
    fact: 'Süleymaniye Camii’ndeki akustik küpler ve is odası teknolojisi, Mimar Sinan’ın sadece estetik değil mühendislik dehasını da gösterir.',
  },
  {
    id: 'gen-sahn-i-seman',
    topic: 'Eğitim Tarihi · Sahn-ı Seman',
    prompt: 'Fatih Sultan Mehmed’in İstanbul’un fethinden sonra kurduğu ve günümüz İstanbul Üniversitesi’nin temeli sayılan sekiz büyük medreseden oluşan külliye hangisidir?',
    choices: ['Sahn-ı Seman Medreseleri', 'Nizamiye Medresesi', 'İznik Medresesi', 'Buruciye Medresesi'],
    correct: 0,
    fact: 'Sahn-ı Seman’da hukuk, tıp, astronomi ve matematik okutulmuş; öğrencilere ücretsiz barınma ve imarethane yemeği sağlanmıştır.',
  },
  {
    id: 'gen-ebru',
    topic: 'Osmanlı Sanatları · Ebru & Hat',
    prompt: 'Kitre ile yoğunlaştırılmış su yüzeyine serpilip şekillendirilen boyaların kâğıda aktarılmasıyla yapılan geleneksel Osmanlı kitap sanatı hangisidir?',
    choices: ['Ebru Sanatı', 'Tezhip Sanatı', 'Minyatür Sanatı', 'Kakmacılık'],
    correct: 0,
    fact: 'Ebru, el yazması kitapların ciltlerinde ve hat levhalarının kenarlarında kullanılmış; sahteciliği önlemek için resmî belgelerde de tercih edilmiştir.',
  },
  {
    id: 'gen-kulliye',
    topic: 'Osmanlı Şehirciliği · Külliye',
    prompt: 'Merkezinde bir cami bulunan; etrafında medrese, kütüphane, şifahane, imarethane ve hamamın bir arada planlandığı Osmanlı yapı topluluğuna ne ad verilir?',
    choices: ['Külliye', 'Bedesten', 'Arasta', 'Ribat'],
    correct: 0,
    fact: 'Külliyeler yeni fethedilen şehirlerin sosyal, kültürel ve ekonomik kalbini oluşturur; imarethanelerinde yoksullara her gün sıcak yemek dağıtılırdı.',
  },
  {
    id: 'gen-bedesten',
    topic: 'Osmanlı Ticareti · Bedesten',
    prompt: 'Osmanlı şehirlerinde mücevher, ipek kumaş ve değerli eşyaların güvenle satıldığı, kasa işlevi de gören kalın duvarlı kapalı çarşı merkezine ne denir?',
    choices: ['Bedesten', 'Menzil', 'Tersane', 'İmarethane'],
    correct: 0,
    fact: 'Fatih’in yaptırdığı Cevahir Bedesteni, zamanla büyüyerek dünyanın en büyük ve en eski kapalı alışveriş merkezi olan Kapalıçarşı’ya dönüştü.',
  },
  {
    id: 'gen-tugra',
    topic: 'Devlet Geleneği · Tuğra & Nişancı',
    prompt: 'Osmanlı’da padişahın ferman ve beratlarına imzası niteliğindeki tuğrayı çeken ve tapu-tahrir defterlerini tutan Divan üyesi kimdir?',
    choices: ['Nişancı', 'Defterdar', 'Kazasker', 'Reisülküttab'],
    correct: 0,
    fact: 'Fethedilen her yeni il ve ilçenin nüfusu ve vergi geliri Nişancı’nın denetimindeki Tahrir Defterleri’ne tek tek kaydedilirdi.',
  },
  {
    id: 'gen-defterdar',
    topic: 'Devlet Maliyesi · Defterdar',
    prompt: 'Osmanlı Devleti’nde bütçeyi hazırlayan, gelir-gider hesaplarını tutan ve hazineden sorumlu olan Divan-ı Hümayun üyesi kimdir?',
    choices: ['Defterdar', 'Kazasker', 'Nişancı', 'Kaptan-ı Derya'],
    correct: 0,
    fact: 'Rumeli ve Anadolu defterdarları, imparatorluğun dört bir yanından toplanan gelirlerin orduya ve imara dengeli dağıtılmasını sağlardı.',
  },
  {
    id: 'gen-tersane-amire',
    topic: 'Denizcilik · Tersane-i Âmire',
    prompt: 'Fatih döneminde temeli atılıp Yavuz ve Kanuni dönemlerinde dev bir gemi inşa üssüne dönüşen, Haliç kıyısındaki baş tersanenin adı nedir?',
    choices: ['Tersane-i Âmire', 'Gelibolu Tersanesi', 'Sinop Tersanesi', 'Alanya Tersanesi'],
    correct: 0,
    fact: 'Kasımpaşa’daki Tersane-i Âmire’de aynı anda onlarca kadırga ve kalyonun omurgası kurulup donatılabiliyordu.',
  },
  {
    id: 'gen-muteferrika',
    topic: 'Kültür Tarihi · İlk Türk Matbaası',
    prompt: '1727 yılında Sait Efendi ile birlikte Osmanlı’da ilk Türk matbaasını kurarak “Vankulu Lügati” ve tarih-coğrafya kitaplarını basan öncü kimdir?',
    choices: ['İbrahim Müteferrika', 'Katip Çelebi', 'Evliya Çelebi', 'Naima Efendi'],
    correct: 0,
    fact: 'Müteferrika Matbaası, Katip Çelebi’nin “Cihannüma”sı dâhil 17 önemli bilimsel ve tarihî eseri geniş okur kitleleriyle buluşturdu.',
  },
  {
    id: 'gen-istimalet',
    topic: 'Fetih Siyaseti · İstimalet',
    prompt: 'Osmanlı’nın yeni fethettiği bölgelerde halka adalet, inanç özgürlüğü ve vergi kolaylığı göstererek gönülleri kazanma politikasına ne ad verilir?',
    choices: ['İstimalet Politikası', 'İskân Politikası', 'Devşirme Politikası', 'Tahrir Politikası'],
    correct: 0,
    fact: '“Gönül alma ve meylettirme” anlamındaki istimalet siyaseti, Osmanlı’nın Balkanlar ve Anadolu’da yüzyıllarca kalıcı olmasını sağladı.',
  },
  {
    id: 'gen-iskan',
    topic: 'Fetih Siyaseti · İskân',
    prompt: 'Rumeli’de fethedilen yeni toprakların bayındır hâle getirilmesi ve kalıcı Türk yurdu olması için Anadolu’dan göçebe ailelerin yerleştirilmesine ne ad verilir?',
    choices: ['İskân Politikası', 'Tımar Sistemi', 'İltizam Sistemi', 'Narh Sistemi'],
    correct: 0,
    fact: 'İskân edilen ailelere toprak, tohum ve birkaç yıl vergi muafiyeti verilerek yol boylarında yeni köy ve kasabalar kuruldu.',
  },
  {
    id: 'gen-koyunhisar',
    topic: 'Kuruluş Zaferleri · 1302 Bapheus',
    prompt: 'Osman Gazi’nin 1302 yılında Bizans merkez ordusunu ilk kez mağlup ederek beyliğin gerçek kuruluşunu dünyaya duyurduğu savaş hangisidir?',
    choices: ['Koyunhisar (Bapheus) Savaşı', 'Palekanon Savaşı', 'Sırpsındığı Savaşı', 'I. Kosova Savaşı'],
    correct: 0,
    fact: 'Ünlü tarihçi Halil İnalcık’a göre 27 Temmuz 1302 Koyunhisar Zaferi, Osmanlı Devleti’nin tarih sahnesine gerçek çıkış tarihidir.',
  },
  {
    id: 'gen-kibris',
    topic: 'Doğu Akdeniz · 1571 Kıbrıs',
    prompt: 'Doğu Akdeniz ticaret yollarını ve hac gemilerini korsan baskınlarından korumak amacıyla 1571’de Lala Mustafa Paşa komutasında fethedilen ada hangisidir?',
    choices: ['Kıbrıs', 'Girit', 'Rodos', 'Midilli'],
    correct: 0,
    fact: 'Kıbrıs’ın fethiyle Anadolu’nun güney kıyıları ile Mısır arasındaki deniz hattı tamamen güvence altına alındı.',
  },
  {
    id: 'gen-rodos',
    provinces: [48],
    topic: 'Ege Fethi · 1522 Rodos',
    prompt: 'Kanuni Sultan Süleyman’ın 1522 yılında altı ay süren zorlu kuşatma sonunda Sen Jan Şövalyeleri’nden aldığı stratejik Ege adası hangisidir?',
    choices: ['Rodos', 'Sakız', 'Girit', 'Bozcaada'],
    correct: 0,
    fact: 'Marmaris üzerinden sevk edilen Osmanlı ordusu, Rodos’u fethederek Ege–Akdeniz geçişindeki en güçlü korsan üssünü ortadan kaldırdı.',
  },
  {
    id: 'gen-azap',
    topic: 'Osmanlı Ordusu · Azaplar',
    prompt: 'Anadolu’nun gönüllü ve bekâr gençlerinden toplanıp savaş meydanında ordunun ön safında düşmanın ilk hücumunu karşılayan hafif piyade sınıfı hangisidir?',
    choices: ['Azaplar', 'Sipahiler', 'Humbaracılar', 'Cebeciler'],
    correct: 0,
    fact: 'Azaplar düşman süvarisini ok yağmuruyla yıprattıktan sonra iki yana açılarak arkadaki topçulara ve Yeniçerilere ateş hattı bırakırdı.',
  },
  {
    id: 'gen-topcu',
    topic: 'Ateşli Silahlar · Topçu Ocağı',
    prompt: 'Osmanlı ordusunda hem sahra toplarını hem de sur yıkan dev kuşatma toplarını döken ve kullanan, I. Murad döneminde temeli atılan ocak hangisidir?',
    choices: ['Topçu Ocağı', 'Saka Ocağı', 'Mehter Ocağı', 'Bostancı Ocağı'],
    correct: 0,
    fact: 'İstanbul’daki Tophane-i Âmire dökümhaneleri, yüzyıllarca Avrupa’nın en gelişmiş tunç top üretim merkezlerinden biri olarak çalıştı.',
  },
]

function shuffleChoices(q: OttomanQuestion, seed: number): Array<{ idx: number; text: string }> {
  const order = [0, 1, 2, 3]
  let rng = hashStr(q.id + ':' + String(seed)) || 1
  for (let i = order.length - 1; i > 0; i--) {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
    const j = rng % (i + 1)
    const tmp = order[i]
    order[i] = order[j]
    order[j] = tmp
  }
  return order.map((idx) => ({ idx, text: q.choices[idx] }))
}

function matchesDistrict(q: OttomanQuestion, districtName?: string, provinceId?: number): boolean {
  if (!q.districts || !q.districts.length || !districtName) return false
  if (q.provinces && q.provinces.length && provinceId && !q.provinces.includes(provinceId)) {
    return false
  }
  const target = normTr(districtName)
  return q.districts.some((d) => normTr(d) === target)
}

function pickFrom(list: OttomanQuestion[], seed: number): OttomanQuestion {
  return list[Math.abs(seed) % list.length]
}

/**
 * Picks a unique, never-repeated knowledge question prioritized by:
 * 1. Target district (saldırılacak ilçe)
 * 2. Target province (saldırılacak il — province-wide first, then other districts in that province)
 * 3. Current capital district (bulunduğun ilçe)
 * 4. Current capital province (bulunduğun il)
 * 5. General Ottoman & Anatolian knowledge pool
 * 6. Any remaining unasked question across Turkey
 */
export const OTTOMAN_QUESTIONS_EN: OttomanQuestion[] = [
  { id: 'en-istanbul-1', provinces: [34], topic: 'İstanbul · 1453 Siege', prompt: 'Which master founder cast the colossal bronze Shahi cannon used by Mehmed II during the 1453 siege of İstanbul?', choices: ['Master Orban', 'Mimar Sinan', 'Piri Reis', 'Ali Kuşçu'], correct: 0, fact: 'Master Orban cast the giant Shahi cannons in Edirne, capable of shattering the triple Theodosian walls of İstanbul.' },
  { id: 'en-istanbul-2', provinces: [34], topic: 'İstanbul · Golden Horn', prompt: 'How did Ottoman warships bypass the heavy iron chain blocking the entrance to the Golden Horn in 1453?', choices: ['Hauled overland on greased timber sleds', 'Sailed around the Black Sea', 'Tunneled beneath Galata Tower', 'Waited for winter ice'], correct: 0, fact: 'Sultan Mehmed II hauled dozens of galleys overnight across the ridges behind Galata directly into the Golden Horn.' },
  { id: 'en-bursa', provinces: [16], topic: 'Bursa · Early Capital', prompt: 'Which Ottoman ruler captured Bursa in 1326 and established it as the first major Ottoman capital?', choices: ['Orhan Gazi', 'Osman Gazi', 'Murad II', 'Selim I'], correct: 0, fact: 'Orhan Gazi conquered Bursa in 1326, turning it into a flourishing center of Ottoman governance and architecture.' },
  { id: 'en-edirne', provinces: [22], topic: 'Edirne · Rumelian Gateway', prompt: 'Which monumental mosque in Edirne did Mimar Sinan call his "masterpiece" of Ottoman architecture?', choices: ['Selimiye Mosque', 'Blue Mosque', 'Süleymaniye Mosque', 'Ulu Mosque'], correct: 0, fact: 'Completed in 1575, the Selimiye Mosque in Edirne crowns the city skyline with one of the finest domes in history.' },
  { id: 'en-canakkale', provinces: [17], topic: 'Çanakkale · Dardanelles', prompt: 'Which twin fortresses did Mehmed II build in 1462 to control maritime passage through the Çanakkale Strait?', choices: ['Kilitbahir & Kale-i Sultaniye', 'Rumeli & Anadolu Hisarı', 'Yedikule & Galata', 'Bodrum & Alanya'], correct: 0, fact: 'Kilitbahir ("Lock of the Sea") and Kale-i Sultaniye guarded the narrowest channel of the Dardanelles.' },
  { id: 'en-trabzon', provinces: [61], topic: 'Trabzon · Black Sea', prompt: 'Which Ottoman Sultan spent his childhood and early princely governorship in Trabzon before ascending the throne?', choices: ['Süleyman the Magnificent', 'Osman Gazi', 'Orhan Gazi', 'Mehmed I'], correct: 0, fact: 'Born in Trabzon in 1494, Süleyman learned statecraft and goldsmithing along the Black Sea coast.' },
  { id: 'en-amasya', provinces: [5], topic: 'Amasya · City of Princes', prompt: 'Why was Amasya renowned throughout the Ottoman Empire as the "City of Şehzadeler"?', choices: ['Future sultans trained there as provincial governors', 'It held the main Ottoman naval dockyard', 'It was the birthplace of the Janissary corps', 'It minted all silver akçe coins'], correct: 0, fact: 'Numerous Ottoman princes, including Mehmed II, Bayezid II, and Selim I, governed Amasya to prepare for the throne.' },
  { id: 'en-sivas', provinces: [58], topic: 'Sivas · Anatolian Crossroads', prompt: 'Which Seljuk architectural complex in Sivas is famous for its twin soaring brick minarets and carved stone portal?', choices: ['Çifte Minareli Medrese', 'İshak Paşa Palace', 'Sümela Monastery', 'Topkapı Palace'], correct: 0, fact: 'Built in 1271, Çifte Minareli Medrese stands along the historic Anatolian Silk Road passing through Sivas.' },
  { id: 'en-konya', provinces: [42], topic: 'Konya · Heart of Anatolia', prompt: 'Before Ottoman unification, Konya served for over two centuries as the famed capital of which Anatolian state?', choices: ['Anatolian Seljuk Sultanate', 'Karesi Beylik', 'Byzantine Empire', 'Candar Beylik'], correct: 0, fact: 'Konya was the cultural and political heart of the Anatolian Seljuks and home to Mevlana Celaleddin Rumi.' },
  { id: 'en-izmir', provinces: [35], topic: 'İzmir · Aegean Coast', prompt: 'Which legendary Ottoman Grand Admiral secured Ottoman naval supremacy across the Aegean and Mediterranean from ports near İzmir?', choices: ['Barbaros Hayreddin Paşa', 'Evliya Çelebi', 'Katip Çelebi', 'Sokullu Mehmed Paşa'], correct: 0, fact: 'Appointed Kaptan-ı Derya in 1533, Barbaros Hayreddin Paşa made the Ottoman fleet masters of the Mediterranean.' },
  { id: 'en-antalya', provinces: [7], topic: 'Antalya · Mediterranean', prompt: 'Which iconic fluted Seljuk minaret remains the enduring historical landmark of Antalya’s old harbor quarter?', choices: ['Yivli Minare', 'Galata Tower', 'Kız Kulesi', 'Clock Tower of İzmir'], correct: 0, fact: 'Built in the 13th century under Sultan Alaeddin Keykubad I, Yivli Minare towers above Antalya’s Kaleiçi.' },
  { id: 'en-adana', provinces: [1], topic: 'Adana · Çukurova', prompt: 'Which Turkmen beylik governed Adana and Çukurova before joining the Ottoman Empire peacefully under Selim I?', choices: ['Ramazanoğulları', 'Karesioğulları', 'Menteşeoğulları', 'Saruhanoğulları'], correct: 0, fact: 'The Ramazanoğulları secured the southern passes through Adana, opening the imperial road toward Syria and Egypt.' },
  { id: 'en-ankara', provinces: [6], topic: 'Ankara · Central Anatolia', prompt: 'Which historic brotherhood of craftsmen and merchants played a vital civic role in Ankara during the early Ottoman era?', choices: ['The Ahi Brotherhood', 'The Sipahi Guild', 'The Hanseatic League', 'The Venetians'], correct: 0, fact: 'The Ahi organization in Ankara maintained trade ethics, mutual aid, and urban governance across Anatolia.' },
  { id: 'en-erzurum', provinces: [25], topic: 'Erzurum · Eastern Bastion', prompt: 'Why was Erzurum fortified with ring bastions (Tabyalar) throughout Ottoman military history?', choices: ['It guarded the primary mountain corridor of Eastern Anatolia', 'It was the largest Mediterranean port', 'It bordered the Aegean islands', 'It stood beside the Dardanelles'], correct: 0, fact: 'Erzurum’s mountain passes and Aziziye bastions anchored the eastern frontier of the empire for centuries.' },
  { id: 'en-van', provinces: [65], topic: 'Van · Lake Van Citadel', prompt: 'Upon which ancient kingdom’s sheer lakeside rock fortress was the Ottoman citadel of Van built?', choices: ['Kingdom of Urartu', 'Kingdom of Lydia', 'Kingdom of Phrygia', 'Kingdom of Pontus'], correct: 0, fact: 'Van Castle rises from the Urartian citadel of Tushpa overlooking Lake Van, the largest lake in Türkiye.' },
  { id: 'en-diyarbakir', provinces: [21], topic: 'Diyarbakır · Basalt Walls', prompt: 'What distinctive dark volcanic stone gives the monumental city walls of Diyarbakır their formidable strength?', choices: ['Black basalt', 'White marble', 'Red sandstone', 'Green granite'], correct: 0, fact: 'Diyarbakır’s ancient black basalt walls stretch over 5 kilometers above the Dicle (Tigris) River valley.' },
  { id: 'en-gen-1', topic: 'Ottoman Army · Janissaries', prompt: 'What was the elite standing infantry corps of the Ottoman Empire, renowned for discipline and matchlock firearms?', choices: ['Janissaries (Yeniçeriler)', 'Akinci Raiders', 'Timarli Sipahis', 'Deli Horsemen'], correct: 0, fact: 'The Janissary corps formed the backbone of Ottoman field armies and siege assaults.' },
  { id: 'en-gen-2', topic: 'Ottoman Logistics · Timar', prompt: 'Under the Ottoman Timar system, what primary military duty did landholding Sipahis owe the Sultan?', choices: ['Maintain and lead equipped cavalrymen on campaign', 'Guard the imperial palace only', 'Manage foreign embassies', 'Build stone bridges'], correct: 0, fact: 'The Timar system funded a vast provincial cavalry force without draining the central gold treasury.' },
  { id: 'en-gen-3', topic: 'Ottoman Navy · Cartography', prompt: 'Which 16th-century Ottoman admiral and cartographer authored the famous maritime atlas "Kitab-ı Bahriye"?', choices: ['Piri Reis', 'Seydi Ali Reis', 'Turgut Reis', 'Kılıç Ali Paşa'], correct: 0, fact: 'Piri Reis compiled meticulous Mediterranean charts and drew a renowned world map in Gelibolu in 1513.' },
  { id: 'en-gen-4', topic: 'Ottoman Governance · Divan', prompt: 'What was the name of the Imperial Council where the Grand Vizier and senior ministers decided state policy?', choices: ['Divan-ı Hümayun', 'Enderun', 'Tersane-i Âmire', 'Tophane'], correct: 0, fact: 'The Divan-ı Hümayun convened in Topkapı Palace to hear petitions, coordinate campaigns, and oversee the treasury.' },
  { id: 'en-gen-5', topic: 'Ottoman Siegecraft · Sappers', prompt: 'Which specialized Ottoman engineering corps dug tunnels beneath enemy walls to collapse fortifications?', choices: ['Lağımcılar (Sappers)', 'Mehteran', 'Solaklar', 'Cebeciler'], correct: 0, fact: 'Ottoman sappers undermined stone towers and bastions with gunpowder galleries during major sieges.' },
  { id: 'en-gen-6', topic: 'Ottoman Music · Mehter', prompt: 'What was the primary battlefield role of the Ottoman Mehter military band during sieges and marches?', choices: ['Raise troop morale and signal maneuvers across the field', 'Entertain foreign envoys only', 'Keep harbor watches', 'Recruit naval rowers'], correct: 0, fact: 'The thunder of kös drums, zurnas, and cymbals inspired Ottoman regiments and echoed across distant fortresses.' },
]

export function pickOttomanQuestion(
  ctxOrProvince: QuizContext | number,
  seed: number,
  askedIds: string[] = []
): PickedOttomanQuestion | null {
  const ctx: QuizContext =
    typeof ctxOrProvince === 'number'
      ? { targetProvinceId: ctxOrProvince }
      : ctxOrProvince

  const isEnMode = lang.value === 'en'
  const bank = isEnMode ? OTTOMAN_QUESTIONS_EN : OTTOMAN_QUESTIONS
  const asked = new Set(askedIds)
  const fresh = bank.filter((q) => !asked.has(q.id))
  if (!fresh.length) return null

  const tProv = ctx.targetProvinceId
  const tDist = ctx.targetDistrictName
  const hProv = ctx.homeProvinceId
  const hDist = ctx.homeDistrictName

  const pickWith = (q: OttomanQuestion, scope: QuizMatchScope, badge: string): PickedOttomanQuestion => ({
    question: q,
    scope,
    badge,
    shuffled: shuffleChoices(q, seed),
  })

  // 1. Target district exact match
  if (tDist) {
    const tDistPool = fresh.filter((q) => matchesDistrict(q, tDist, tProv))
    if (tDistPool.length) {
      return pickWith(
        pickFrom(tDistPool, seed),
        'target-district',
        (isEnMode ? 'Target District · ' : 'Hedef İlçe · ') + tDist + (ctx.targetProvinceName ? ' (' + ctx.targetProvinceName + ')' : '')
      )
    }
  }

  // 2. Target province match (prefer province-general questions first, then province's historic districts)
  if (tProv) {
    const tProvGeneral = fresh.filter((q) => q.provinces?.includes(tProv) && (!q.districts || !q.districts.length))
    if (tProvGeneral.length) {
      return pickWith(
        pickFrom(tProvGeneral, seed),
        'target-province',
        (isEnMode ? 'Target Province · ' : 'Hedef İl · ') + (ctx.targetProvinceName || (isEnMode ? 'Assault Zone' : 'Saldırı Bölgesi'))
      )
    }
    const tProvAny = fresh.filter((q) => q.provinces?.includes(tProv))
    if (tProvAny.length) {
      return pickWith(
        pickFrom(tProvAny, seed),
        'target-province',
        (isEnMode ? 'Target Province · ' : 'Hedef İl · ') + (ctx.targetProvinceName || (isEnMode ? 'Assault Zone' : 'Saldırı Bölgesi'))
      )
    }
  }

  // 3. Current capital / home district exact match
  if (hDist) {
    const hDistPool = fresh.filter((q) => matchesDistrict(q, hDist, hProv))
    if (hDistPool.length) {
      return pickWith(
        pickFrom(hDistPool, seed),
        'home-district',
        (isEnMode ? 'Your District · ' : 'Bulunduğun İlçe · ') + hDist + (ctx.homeProvinceName ? ' (' + ctx.homeProvinceName + ')' : '')
      )
    }
  }

  // 4. Current capital / home province match
  if (hProv) {
    const hProvGeneral = fresh.filter((q) => q.provinces?.includes(hProv) && (!q.districts || !q.districts.length))
    if (hProvGeneral.length) {
      return pickWith(
        pickFrom(hProvGeneral, seed),
        'home-province',
        (isEnMode ? 'Your Province · ' : 'Bulunduğun İl · ') + (ctx.homeProvinceName || (isEnMode ? 'Capital' : 'Başkent'))
      )
    }
    const hProvAny = fresh.filter((q) => q.provinces?.includes(hProv))
    if (hProvAny.length) {
      return pickWith(
        pickFrom(hProvAny, seed),
        'home-province',
        (isEnMode ? 'Your Province · ' : 'Bulunduğun İl · ') + (ctx.homeProvinceName || (isEnMode ? 'Capital' : 'Başkent'))
      )
    }
  }

  // 5. General Ottoman & Anatolian knowledge pool
  const general = fresh.filter((q) => (!q.provinces || !q.provinces.length) && (!q.districts || !q.districts.length))
  if (general.length) {
    return pickWith(pickFrom(general, seed), 'general', isEnMode ? 'Ottoman & Anatolian History' : 'Osmanlı & Anadolu Tarihi')
  }

  // 6. Any remaining unasked regional question so player never runs out early
  return pickWith(pickFrom(fresh, seed), 'general', isEnMode ? 'Anatolian Heritage & History' : 'Anadolu Kültür & Tarih Mirası')
}
