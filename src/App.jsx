import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { auth, db, googleProvider } from './firebase';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { collection, doc, getDocs, getDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getOpponentLogos } from './teamLogos';

function OpponentLogos({ match, size = 'md' }) {
  const logos = getOpponentLogos(match);
  if (logos.length === 0) return null;

  const imageSize = size === 'lg' ? 'h-16 w-16 md:h-20 md:w-20' : 'h-11 w-11';

  return (
    <div className="flex shrink-0 -space-x-2" aria-label="Logo soupeře">
      {logos.map((logo) => (
        <span
          key={logo.src}
          className="inline-flex rounded-full bg-white p-1 shadow-md ring-1 ring-black/10"
          title={logo.alt}
        >
          <img src={logo.src} alt={logo.alt} className={`${imageSize} object-contain`} />
        </span>
      ))}
    </div>
  );
}

function AskLipuvkaWeb() {
  const navigate = useNavigate();
  const location = useLocation();
  const isCalendarPage = location.pathname === '/kalendar';
  const isRegistrationPage = location.pathname === '/registrace';

  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [isTrainersOpen, setIsTrainersOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setIsRegistrationOpen(isRegistrationPage);
  }, [isRegistrationPage]);

  const [isClubDropdownOpen, setIsClubDropdownOpen] = useState(false);
  const [isTeamsDropdownOpen, setIsTeamsDropdownOpen] = useState(false);
  const [isMobileTeamsDropdownOpen, setIsMobileTeamsDropdownOpen] = useState(false);
  const [isMobileClubDropdownOpen, setIsMobileClubDropdownOpen] = useState(false);
  const [clubPopupContent, setClubPopupContent] = useState(null);

  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(null);
  const [gallerySource, setGallerySource] = useState('global');
  const [showAllTeamAlbums, setShowAllTeamAlbums] = useState(false);

  const [activeCategory, setActiveCategory] = useState(() => {
    try {
      const savedCategory = localStorage.getItem('ask-lipuvka-active-category');
      return savedCategory || 'mladsi-pripravka';
    } catch (error) {
      return 'mladsi-pripravka';
    }
  });
  const [visitCount, setVisitCount] = useState(null);

  const [firebaseNews, setFirebaseNews] = useState([]);
  const [firebaseMatches, setFirebaseMatches] = useState([]);
  const [firebaseGallery, setFirebaseGallery] = useState([]);
  const [firebaseTrainings, setFirebaseTrainings] = useState([]);
  const [firebaseTrainingBreaks, setFirebaseTrainingBreaks] = useState([]);
  const [firebaseCalendarEvents, setFirebaseCalendarEvents] = useState([]);
  const [firebaseCoaches, setFirebaseCoaches] = useState([]);
  const [siteDataReady, setSiteDataReady] = useState(false);

  const DEFAULT_CURRENT_SEASON = '2025/26';
  const NEXT_SEASON = '2026/27';
  const ARCHIVE_SEASON = '2025/26';
  const [currentSeason, setCurrentSeason] = useState(DEFAULT_CURRENT_SEASON);
  const [selectedSeason, setSelectedSeason] = useState(DEFAULT_CURRENT_SEASON);
  const [seasonTeams, setSeasonTeams] = useState(null);
  const CURRENT_SEASON = selectedSeason;
  const getItemSeason = (item) => item?.season || ARCHIVE_SEASON;
  const getSeasonDocId = (season) => String(season || DEFAULT_CURRENT_SEASON).replace(/\//g, '-');

  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [scheduleSeasonPart, setScheduleSeasonPart] = useState(() => {
    const month = new Date().getMonth() + 1;
    return month >= 7 ? 'autumn' : 'spring';
  });
  const [selectedCalendarEventDetail, setSelectedCalendarEventDetail] = useState(null);

  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [selectedNewsImage, setSelectedNewsImage] = useState(null);
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    return localStorage.getItem('ask-lipuvka-theme') || 'dark';
  });


  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const todayStart = useMemo(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  }, []);

  const [calendarView, setCalendarView] = useState(() => {
    if (typeof window === 'undefined') return 'month';
    const savedView = localStorage.getItem('ask-lipuvka-calendar-view');
    return ['month', 'week', 'day'].includes(savedView) ? savedView : 'month';
  });
  const [calendarTeamFilter, setCalendarTeamFilter] = useState(() => {
    if (typeof window === 'undefined') return 'all';
    return localStorage.getItem('ask-lipuvka-calendar-team-filter') || 'all';
  });
  const [calendarCursorDate, setCalendarCursorDate] = useState(todayStart);

  const categories = [
    {
      id: 'predpripravka',
      label: 'Předpřípravka',
      shortLabel: 'U7',
      image: '/tym-u7.jpg',
    },
    {
      id: 'mladsi-pripravka',
      label: 'Mladší přípravka',
      shortLabel: 'U9',
      image: '/tym-u9.jpg',
    },
    {
      id: 'starsi-pripravka',
      label: 'Starší přípravka',
      shortLabel: 'U11',
      image: '/tym-u11.jpg',
    },
    {
      id: 'mladsi-zaci',
      label: 'Mladší žáci',
      shortLabel: 'U13',
      image: '/field.png',
    },
    {
      id: 'starsi-zaci',
      label: 'Starší žáci',
      shortLabel: 'U15',
      image: '/field.png',
    },
    {
      id: 'mladsi-dorost',
      label: 'Mladší dorost',
      shortLabel: 'U17',
      image: '/field.png',
    },
    {
      id: 'starsi-dorost',
      label: 'Starší dorost',
      shortLabel: 'U19',
      image: '/field.png',
    },
  ];


  const matchTypeOptions = [
    { id: 'league', label: 'Mistrovské utkání', shortLabel: 'Mistrovské', icon: '🏆', className: 'bg-blue-100 text-blue-700', darkClassName: 'bg-blue-500/15 text-blue-200 ring-1 ring-blue-500/20' },
    { id: 'friendly', label: 'Přátelské utkání', shortLabel: 'Přátelské', icon: '🤝', className: 'bg-emerald-100 text-emerald-700', darkClassName: 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/20' },
    { id: 'tournament', label: 'Turnaj', shortLabel: 'Turnaj', icon: '🎯', className: 'bg-purple-100 text-purple-700', darkClassName: 'bg-purple-500/15 text-purple-200 ring-1 ring-purple-500/20' },
  ];

  const getMatchType = (value) =>
    matchTypeOptions.find((item) => item.id === value) || matchTypeOptions[0];

  const getMatchTypeBadgeClass = (type) =>
    theme === 'dark' ? type.darkClassName : type.className;

  const scheduleSeasonPartOptions = [
    { id: 'autumn', label: 'Podzim' },
    { id: 'spring', label: 'Jaro' },
    { id: 'all', label: 'Vše' },
  ];

  const getMatchSeasonPart = (match) => {
    if (match?.seasonPart === 'autumn' || match?.seasonPart === 'spring') return match.seasonPart;
    const matchDate = parseMatchDate(match?.date || '');
    const month = matchDate.getMonth() + 1;
    if (!Number.isFinite(month)) return 'autumn';
    return month >= 7 ? 'autumn' : 'spring';
  };

  const defaultSeasonTeams = useMemo(() => ({
    predpripravka: true,
    'mladsi-pripravka': true,
    'starsi-pripravka': true,
    'mladsi-zaci': false,
    'starsi-zaci': false,
    'mladsi-dorost': false,
    'starsi-dorost': false,
  }), []);

  const visibleCategories = useMemo(() => {
    if (!siteDataReady || !seasonTeams) return [];
    const activeTeams = seasonTeams;
    const visible = categories.filter((category) => activeTeams[category.id] !== false);
    return visible.length > 0 ? visible : categories.slice(0, 3);
  }, [seasonTeams, defaultSeasonTeams, siteDataReady]);

  const faqItems = [
    {
      question: 'Kolik stojí fotbal?',
      answer:
        'Členský příspěvek je 1 500 Kč za půl roku. Snažíme se, aby byl fotbal dostupný pro všechny děti, a zároveň aby to u nás mělo smysl a děti to bavilo.',
    },
    {
      question: 'Co když dítě nikdy nehrálo fotbal?',
      answer: 'To vůbec nevadí. Děti se u nás učí úplně od začátku.',
    },
    {
      question: 'Může si to dítě jen vyzkoušet?',
      answer: 'Ano, klidně přijďte na trénink a uvidíte, jestli ho to bude bavit.',
    },
    {
      question: 'Co potřebuje dítě na trénink?',
      answer:
        'Stačí sportovní oblečení, boty a pití. Oblečení je dobré přizpůsobit počasí, protože většina tréninků probíhá venku.',
    },
    {
      question: 'Jaké soutěže hrajeme a pro jak staré děti?',
      answer:
        'V sezóně 2026/2027 hrajeme soutěže v rámci okresu Blansko ve třech kategoriích: mladší přípravka U9 pro děti přibližně 7–9 let, starší přípravka U11 pro děti 9–11 let a mladší žáci U13 pro děti 11–13 let.',
    },
    {
      question: 'Od kolika let berete děti?',
      answer: 'Přibližně od 5 let.',
    },
  ];

  const newsItems = [
    {
      category: 'mladsi-pripravka',
      title: 'Otevření nové hospody na Zelený čtvrtek',
      text: 'Na Zelený čtvrtek, tedy 2. 4., bude na areálu otevřena nová hospoda. Na otvíračku bude připravené i zelené pivo.',
      date: '2. 4. 2026',
    },
    {
      category: 'predpripravka',
      title: 'Předpřípravka je připravena na další ročník',
      text: 'Kategorie je na webu nachystaná. Jakmile bude známý program a další informace, snadno doplníme novinky i zápasy.',
      date: '1. 4. 2026',
    },
    {
      category: 'starsi-pripravka',
      title: 'Starší přípravka je připravena do budoucna',
      text: 'Kategorie je založená dopředu, aby bylo možné snadno doplnit zápasy, trenéry i další novinky pro příští sezonu.',
      date: '1. 4. 2026',
    },
  ];

  const team = {
    management: [
      {
        name: 'Roman Skovajsa',
        role: 'Předseda mládeže',
        subrole: 'Člen výboru ASK Lipůvka',
        photo: '/treneri/skovajsa.jpg',
      },
      {
        name: 'Radek Mánek',
        role: 'Vedoucí mládeže',
        subrole: 'Organizace a komunikace',
        licence: 'FAČR C+',
        phone: '606148368',
        phoneLabel: '606 148 368',
        email: 'radek.manek@email.cz',
        photo: '/treneri/manek.jpg',
      },
    ],
    trainers: [
      {
        category: 'predpripravka',
        name: 'Jan Gebauer',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '737146918',
        phoneLabel: '737 146 918',
        photo: '/treneri/gebauer.jpg',
      },
      {
        category: 'predpripravka',
        name: 'Jiří Filipčík',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '737235850',
        phoneLabel: '737 235 850',
        photo: '/treneri/filipcik.jpg',
      },
      {
        category: 'mladsi-pripravka',
        name: 'Zdenko Adámek',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '727836386',
        phoneLabel: '727 836 386',
        photo: '/treneri/adamek.jpg',
      },
      {
        category: 'mladsi-pripravka',
        name: 'Dalibor Hudec',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '737337966',
        phoneLabel: '737 337 966',
        photo: '/treneri/hudec.jpg',
      },
      {
        category: 'mladsi-pripravka',
        name: 'Jan Večeřa',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '733165250',
        phoneLabel: '733 165 250',
        photo: '/treneri/vecera.jpg',
      },
      {
        category: 'mladsi-pripravka',
        name: 'Radek Slavík',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '776423813',
        phoneLabel: '776 423 813',
        photo: '/treneri/slavik.jpg',
      },
      {
        category: 'starsi-pripravka',
        name: 'Libor Vinkler',
        role: 'Trenér',
        licence: 'Grassroots',
        phone: '736205150',
        phoneLabel: '736 205 150',
        photo: '/treneri/vinkler.jpg',
      },
    ],
  };

  const firebaseSeasonCoaches = useMemo(() => {
    return firebaseCoaches
      .filter((person) => getItemSeason(person) === CURRENT_SEASON && person.active !== false)
      .sort((a, b) => {
        const groupCompare = String(a.group || 'trainer').localeCompare(String(b.group || 'trainer'), 'cs');
        if (groupCompare !== 0) return groupCompare;
        const orderCompare = (Number(a.order) || 0) - (Number(b.order) || 0);
        if (orderCompare !== 0) return orderCompare;
        return String(a.name || '').localeCompare(String(b.name || ''), 'cs');
      });
  }, [firebaseCoaches, CURRENT_SEASON]);

  const publicTeam = useMemo(() => {
    if (firebaseSeasonCoaches.length === 0) return team;

    return {
      management: firebaseSeasonCoaches.filter((person) => person.group === 'management'),
      trainers: firebaseSeasonCoaches.filter((person) => person.group !== 'management'),
    };
  }, [firebaseSeasonCoaches]);

  const matches = [
    {
      category: 'mladsi-pripravka',
      date: '15. 3. 2026',
      opponent: 'Halový turnaj Blansko',
      time: '---',
      home: false,
      venue: 'Blansko',
      matchLabel1: 'Turnaj',
      result1: '1. místo v turnaji',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: 'Halový turnaj Blansko',
      article:
        'Naši nejmenší fotbalisté odehráli poslední halový turnaj zimní přípravy. Ve všech zápasech prokázali bojovnost a fotbalové srdce. Nakonec se probojovali do finále, kdy rozhodujícím gólem Tobíka Hudce v posledních minutách vybojovali krásné první místo. Děkujeme hráčům a v neposlední řadě rodičům za podporu.',
      photos: ['/zapasy/blansko1.jpg', '/zapasy/blansko2.jpg'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '2. 4. 2026',
      opponent: 'RDR RJY/RJ',
      time: '17:00 / 18:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '9. 4. 2026',
      opponent: 'RDR DX/D',
      time: '17:00 / 18:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '14. 4. 2026',
      opponent: 'Olomučany/Babice',
      time: '17:00 / 18:00',
      home: false,
      venue: 'hřiště Olomučany',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '23. 4. 2026',
      opponent: 'Ostrov/Lipovec',
      time: '17:00 / 18:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '30. 4. 2026',
      opponent: 'Blansko C + (pozveme 1 tým)',
      time: '17:00 / 18:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '12. 5. 2026',
      opponent: 'Kras',
      time: '17:00 / 18:00',
      home: false,
      venue: 'hřiště Jedovnice',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '14. 5. 2026',
      opponent: 'Blansko A a B',
      time: '17:00 / 18:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '24. 5. 2026',
      opponent: 'Knínice',
      time: '10:15',
      home: false,
      venue: 'hřiště Knínice',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '28. 5. 2026',
      opponent: 'Boskovice',
      time: '17:00 / 18:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '4. 6. 2026',
      opponent: 'Letovice',
      time: '16:30 / 17:30',
      home: false,
      venue: 'hřiště Letovice',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
    {
      category: 'mladsi-pripravka',
      date: '14. 6. 2026',
      opponent: 'RDR/RY + závěrečná',
      time: '14:00 / 15:00',
      home: true,
      venue: 'Lipůvka',
      matchLabel1: '',
      result1: '',
      scorers1: '',
      matchLabel2: '',
      result2: '',
      scorers2: '',
      articleTitle: '',
      article: '',
      photos: ['/field.png'],
      galleryAlbumId: '',
    },
  ];

  const parseMatchDate = (dateString) => {
    const parts = dateString.split('.').map((part) => part.trim()).filter(Boolean);
    const [day, month, year] = parts;
    return new Date(Number(year), Number(month) - 1, Number(day));
  };

  const isSameDay = (dateA, dateB) =>
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate();

  const isVideoFile = (filePath) => {
    if (!filePath || typeof filePath !== 'string') return false;
    return /\.(mp4|webm|ogg)$/i.test(filePath);
  };


  const padCalendarNumber = (value) => String(value).padStart(2, '0');

  const formatCalendarDate = (date) => {
    return `${date.getFullYear()}${padCalendarNumber(date.getMonth() + 1)}${padCalendarNumber(date.getDate())}`;
  };

  const formatDateInputKey = (date) => {
    return `${date.getFullYear()}-${padCalendarNumber(date.getMonth() + 1)}-${padCalendarNumber(date.getDate())}`;
  };

  const formatTrainingDateLabel = (value) => {
    if (!value) return '';
    const [year, month, day] = String(value).split('-');
    if (!year || !month || !day) return value;
    return `${Number(day)}. ${Number(month)}. ${year}`;
  };

  const isTrainingActiveOnDate = (training, date) => {
    if (training.active === false) return false;
    const dayKey = formatDateInputKey(date);
    if (training.validFrom && dayKey < training.validFrom) return false;
    if (training.validTo && dayKey > training.validTo) return false;
    return true;
  };

  const getTrainingValidityText = (training) => {
    if (!training.validFrom && !training.validTo) return '';
    const from = training.validFrom ? formatTrainingDateLabel(training.validFrom) : 'začátek sezony';
    const to = training.validTo ? formatTrainingDateLabel(training.validTo) : 'bez konce';
    return `Platí: ${from} – ${to}`;
  };

  const parseFirstMatchTime = (timeString) => {
    if (!timeString || typeof timeString !== 'string') return null;
    const match = timeString.match(/(\d{1,2})[:.](\d{2})/);
    if (!match) return null;
    return {
      hours: Number(match[1]),
      minutes: Number(match[2]),
    };
  };

  const weekdayLabels = {
    1: 'Pondělí',
    2: 'Úterý',
    3: 'Středa',
    4: 'Čtvrtek',
    5: 'Pátek',
    6: 'Sobota',
    7: 'Neděle',
  };

  const getWeekdayLabel = (weekday) => weekdayLabels[String(weekday)] || weekday;

  const getCategoryLabel = (categoryId) => {
    const cat = categories.find((c) => c.id === categoryId);
    return cat?.label || categoryId || '';
  };

  const getNextTrainingDate = (weekday) => {
    const targetDay = Number(weekday) === 7 ? 0 : Number(weekday);
    const today = new Date();
    const result = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let diff = targetDay - result.getDay();
    if (diff < 0) diff += 7;
    result.setDate(result.getDate() + diff);
    return result;
  };

  const parseTrainingTime = (value) => {
    const [hours, minutes] = String(value || '').split(':').map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    return { hours, minutes };
  };

  const buildTrainingGoogleCalendarUrl = (training) => {
    const firstDate = getNextTrainingDate(training.weekday);
    const startTime = parseTrainingTime(training.timeFrom);
    const endTime = parseTrainingTime(training.timeTo) || startTime;
    const start = new Date(firstDate);
    const end = new Date(firstDate);

    if (startTime) start.setHours(startTime.hours, startTime.minutes, 0, 0);
    if (endTime) end.setHours(endTime.hours, endTime.minutes, 0, 0);
    if (end <= start) end.setTime(start.getTime() + 90 * 60 * 1000);

    const dates = `${formatCalendarDate(start)}T${padCalendarNumber(start.getHours())}${padCalendarNumber(start.getMinutes())}00/${formatCalendarDate(end)}T${padCalendarNumber(end.getHours())}${padCalendarNumber(end.getMinutes())}00`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `Trénink ASK Lipůvka – ${getCategoryShortLabel(training.category)}`,
      dates,
      ctz: 'Europe/Prague',
      details: [
        `Tým: ${getCategoryLabel(training.category)}`,
        `Den: ${getWeekdayLabel(training.weekday)}`,
        `Čas: ${training.timeFrom}–${training.timeTo}`,
        training.note ? `Poznámka / místo: ${training.note}` : '',
      ].filter(Boolean).join('\n'),
      location: training.note || 'Lipůvka',
      recur: 'RRULE:FREQ=WEEKLY',
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const buildGoogleCalendarUrl = (match) => {
    const matchDate = parseMatchDate(match.date);
    const firstTime = parseFirstMatchTime(match.time);
    const title = match.home
      ? `ASK Lipůvka vs. ${match.opponent}`
      : `${match.opponent} vs. ASK Lipůvka`;

    let dates;
    if (firstTime) {
      const start = new Date(matchDate);
      start.setHours(firstTime.hours, firstTime.minutes, 0, 0);
      const end = new Date(start.getTime() + 90 * 60 * 1000);
      dates = `${formatCalendarDate(start)}T${padCalendarNumber(start.getHours())}${padCalendarNumber(start.getMinutes())}00/${formatCalendarDate(end)}T${padCalendarNumber(end.getHours())}${padCalendarNumber(end.getMinutes())}00`;
    } else {
      const end = new Date(matchDate);
      end.setDate(end.getDate() + 1);
      dates = `${formatCalendarDate(matchDate)}/${formatCalendarDate(end)}`;
    }

    const details = [
      activeCategoryLabel ? `Kategorie: ${activeCategoryLabel}` : '',
      match.time ? `Čas: ${match.time}` : '',
      match.venue ? `Místo: ${match.venue}` : '',
      match.result1 || match.result2 ? `Výsledek: ${[match.result1, match.result2].filter(Boolean).join(' / ')}` : '',
    ].filter(Boolean).join('\n');

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates,
      ctz: 'Europe/Prague',
      details,
      location: match.venue || (match.home ? 'Lipůvka' : ''),
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const allAvailableNews = useMemo(() => {
    return firebaseNews.length > 0 ? firebaseNews : newsItems;
  }, [firebaseNews]);

  const allAvailableMatches = useMemo(() => {
    return firebaseMatches.length > 0 ? firebaseMatches : matches;
  }, [firebaseMatches]);

  const seasonOptions = useMemo(() => {
    const seasons = [currentSeason, DEFAULT_CURRENT_SEASON, NEXT_SEASON];

    allAvailableNews.forEach((item) => seasons.push(getItemSeason(item)));
    allAvailableMatches.forEach((item) => seasons.push(getItemSeason(item)));
    firebaseGallery.forEach((item) => seasons.push(getItemSeason(item)));
    firebaseTrainings.forEach((item) => seasons.push(getItemSeason(item)));
    firebaseCalendarEvents.forEach((item) => seasons.push(getItemSeason(item)));
    firebaseCoaches.forEach((item) => seasons.push(getItemSeason(item)));

    return [...new Set(seasons.filter(Boolean))].sort((a, b) => b.localeCompare(a, 'cs'));
  }, [allAvailableNews, allAvailableMatches, firebaseGallery, firebaseTrainings, firebaseCalendarEvents, firebaseCoaches, currentSeason]);

  const handleSeasonChange = async (value) => {
    setSelectedSeason(value);
    setShowAllTeamAlbums(false);
    setSeasonTeams(null);

    try {
      const seasonTeamsSnapshot = await getDoc(doc(db, 'seasonTeams', getSeasonDocId(value)));
      setSeasonTeams({
        ...defaultSeasonTeams,
        ...(seasonTeamsSnapshot.exists() ? seasonTeamsSnapshot.data()?.teams || {} : {}),
      });
    } catch (error) {
      console.warn('Nepodařilo se načíst týmy pro vybranou sezonu:', error);
      setSeasonTeams(defaultSeasonTeams);
    }
  };

  const availableNews = useMemo(() => {
    return allAvailableNews.filter((item) => getItemSeason(item) === CURRENT_SEASON);
  }, [allAvailableNews, CURRENT_SEASON]);

  const availableMatches = useMemo(() => {
    return allAvailableMatches.filter((match) => getItemSeason(match) === CURRENT_SEASON);
  }, [allAvailableMatches, CURRENT_SEASON]);

  const availableTrainings = useMemo(() => {
    return firebaseTrainings
      .filter((training) => getItemSeason(training) === CURRENT_SEASON && training.active !== false)
      .filter((training) => visibleCategories.some((category) => category.id === training.category))
      .sort((a, b) => {
        const weekdayCompare = Number(a.weekday || 0) - Number(b.weekday || 0);
        if (weekdayCompare !== 0) return weekdayCompare;
        return String(a.timeFrom || '').localeCompare(String(b.timeFrom || ''), 'cs');
      });
  }, [firebaseTrainings, CURRENT_SEASON, visibleCategories]);

  const availableTrainingBreaks = useMemo(() => {
    return firebaseTrainingBreaks
      .filter((item) => getItemSeason(item) === CURRENT_SEASON && item.active !== false)
      .filter((item) => item.category === 'all' || visibleCategories.some((category) => category.id === item.category));
  }, [firebaseTrainingBreaks, CURRENT_SEASON, visibleCategories]);

  const availableCalendarEvents = useMemo(() => {
    return firebaseCalendarEvents
      .filter((item) => getItemSeason(item) === CURRENT_SEASON && item.active !== false)
      .filter((item) => item.category === 'all' || visibleCategories.some((category) => category.id === item.category))
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''), 'cs'));
  }, [firebaseCalendarEvents, CURRENT_SEASON, visibleCategories]);

  const activeCategoryTrainings = useMemo(() => {
    return availableTrainings.filter(
      (training) => training.category === activeCategory && isTrainingActiveOnDate(training, todayStart)
    );
  }, [availableTrainings, activeCategory, todayStart]);

  const calendarMatches = useMemo(() => {
    return availableMatches
      .filter((match) => visibleCategories.some((category) => category.id === match.category))
      .sort((a, b) => parseMatchDate(a.date) - parseMatchDate(b.date));
  }, [availableMatches, visibleCategories]);

  const upcomingCalendarMatches = useMemo(() => {
    return calendarMatches.filter((match) => parseMatchDate(match.date) >= todayStart).slice(0, 12);
  }, [calendarMatches, todayStart]);

  const availableGallery = useMemo(() => {
    return firebaseGallery.filter((album) => getItemSeason(album) === CURRENT_SEASON);
  }, [firebaseGallery, CURRENT_SEASON]);

  const archiveMatches = useMemo(() => {
    return allAvailableMatches
      .filter((match) => getItemSeason(match) === ARCHIVE_SEASON)
      .sort((a, b) => parseMatchDate(b.date) - parseMatchDate(a.date));
  }, [allAvailableMatches]);

  const archiveNews = useMemo(() => {
    return allAvailableNews.filter((item) => getItemSeason(item) === ARCHIVE_SEASON);
  }, [allAvailableNews, CURRENT_SEASON]);

  const archiveGalleryAlbums = useMemo(() => {
    return firebaseGallery.filter((album) => getItemSeason(album) === ARCHIVE_SEASON);
  }, [firebaseGallery]);

  const globalGalleryAlbums = useMemo(() => {
    return availableGallery.filter((album) => album.type === 'global');
  }, [availableGallery]);

  const getAlbumMatchDate = (albumId) => {
    const linkedMatch = availableMatches.find((match) => match.galleryAlbumId === albumId);
    if (!linkedMatch?.date) return new Date(0);
    return parseMatchDate(linkedMatch.date);
  };

  const getAlbumMatch = (albumId) => {
    return availableMatches.find((match) => match.galleryAlbumId === albumId) || null;
  };

  const teamGalleryAlbums = useMemo(() => {
    return availableGallery
      .filter((album) => album.type === 'team' && album.category === activeCategory)
      .sort((a, b) => getAlbumMatchDate(b.id) - getAlbumMatchDate(a.id));
  }, [availableGallery, activeCategory, availableMatches]);

  const visibleTeamGalleryAlbums = useMemo(() => {
    return showAllTeamAlbums ? teamGalleryAlbums : teamGalleryAlbums.slice(0, 3);
  }, [teamGalleryAlbums, showAllTeamAlbums]);

  const hasMoreTeamAlbums = teamGalleryAlbums.length > 3;

  const filteredNews = useMemo(
    () => availableNews.filter((item) => item.category === activeCategory),
    [availableNews, activeCategory]
  );

  const filteredMatches = useMemo(
    () => availableMatches.filter((match) => match.category === activeCategory),
    [availableMatches, activeCategory]
  );

  const filteredCalendarEvents = useMemo(
    () => availableCalendarEvents.filter((event) => event.category === 'all' || event.category === activeCategory),
    [availableCalendarEvents, activeCategory]
  );

  const parseCalendarEventDate = (event) => {
    if (!event?.date) return new Date(0);

    const eventDate = new Date(event.date);
    if (Number.isNaN(eventDate.getTime())) return new Date(0);

    const startTime = parseTrainingTime(event.timeFrom);
    if (startTime) {
      eventDate.setHours(startTime.hours, startTime.minutes, 0, 0);
    } else {
      eventDate.setHours(9, 0, 0, 0);
    }

    return eventDate;
  };

  const upcomingMatches = filteredMatches
    .filter((m) => {
      const matchDate = parseMatchDate(m.date);
      const diffDays = (matchDate - todayStart) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 14;
    })
    .sort((a, b) => parseMatchDate(a.date) - parseMatchDate(b.date));

  const upcomingEvents = filteredCalendarEvents
    .filter((event) => {
      const eventDate = parseCalendarEventDate(event);
      const diffDays = (eventDate - todayStart) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 14;
    })
    .sort((a, b) => parseCalendarEventDate(a) - parseCalendarEventDate(b));

  const upcomingScheduleItems = [
    ...upcomingMatches.map((match) => ({
      type: 'match',
      id: `match-${match.id || `${match.date}-${match.opponent}`}`,
      date: parseMatchDate(match.date),
      match,
    })),
    ...upcomingEvents.map((event) => ({
      type: 'event',
      id: `event-${event.id || `${event.date}-${event.title}`}`,
      date: parseCalendarEventDate(event),
      event,
    })),
  ].sort((a, b) => a.date - b.date);

  const playedMatches = filteredMatches
    .filter((m) => parseMatchDate(m.date) < todayStart)
    .sort((a, b) => parseMatchDate(b.date) - parseMatchDate(a.date));

  const latestPlayedMatch = playedMatches.length > 0 ? playedMatches[0] : null;
  const otherPlayedMatches = playedMatches.length > 1 ? playedMatches.slice(1) : [];

  const fullScheduleMatches = [...filteredMatches]
    .filter((match) => scheduleSeasonPart === 'all' || getMatchSeasonPart(match) === scheduleSeasonPart)
    .sort((a, b) => parseMatchDate(a.date) - parseMatchDate(b.date));

  const activeCategoryData = categories.find((category) => category.id === activeCategory);
  const activeCategoryLabel = activeCategoryData?.label || '';
  const activeCategoryShortLabel = activeCategoryData?.shortLabel || '';
  const activeCategoryImage = activeCategoryData?.image || '/field.png';

  const selectedPhoto =
    selectedAlbum && selectedPhotoIndex !== null
      ? selectedAlbum.photos?.[selectedPhotoIndex]
      : null;

  const getCategoryShortLabel = (categoryId) => {
    const cat = categories.find((c) => c.id === categoryId);
    return cat?.shortLabel || '';
  };

  const getCategoryStyle = (categoryId) => {
    switch (categoryId) {
      case 'predpripravka':
        return {
          badge: 'bg-blue-600 text-white',
          softBadge: 'bg-blue-100 text-blue-700',
          light: 'bg-blue-50 border-blue-200',
          text: 'text-blue-600',
          button: 'bg-blue-600 text-white hover:bg-blue-700',
          buttonOutline: 'border-blue-500 text-blue-600 hover:bg-blue-50',
        };
      case 'mladsi-pripravka':
        return {
          badge: 'bg-green-600 text-white',
          softBadge: 'bg-green-100 text-green-700',
          light: 'bg-green-50 border-green-200',
          text: 'text-green-600',
          button: 'bg-green-600 text-white hover:bg-green-700',
          buttonOutline: 'border-green-500 text-green-600 hover:bg-green-50',
        };
      case 'starsi-pripravka':
        return {
          badge: 'bg-orange-500 text-white',
          softBadge: 'bg-orange-100 text-orange-700',
          light: 'bg-orange-50 border-orange-200',
          text: 'text-orange-600',
          button: 'bg-orange-500 text-white hover:bg-orange-600',
          buttonOutline: 'border-orange-500 text-orange-600 hover:bg-orange-50',
        };
      case 'mladsi-zaci':
        return {
          badge: 'bg-purple-600 text-white',
          softBadge: 'bg-purple-100 text-purple-700',
          light: 'bg-purple-50 border-purple-200',
          text: 'text-purple-600',
          button: 'bg-purple-600 text-white hover:bg-purple-700',
          buttonOutline: 'border-purple-500 text-purple-600 hover:bg-purple-50',
        };
      case 'starsi-zaci':
        return {
          badge: 'bg-red-600 text-white',
          softBadge: 'bg-red-100 text-red-700',
          light: 'bg-red-50 border-red-200',
          text: 'text-red-600',
          button: 'bg-red-600 text-white hover:bg-red-700',
          buttonOutline: 'border-red-500 text-red-600 hover:bg-red-50',
        };
      case 'mladsi-dorost':
        return {
          badge: 'bg-indigo-600 text-white',
          softBadge: 'bg-indigo-100 text-indigo-700',
          light: 'bg-indigo-50 border-indigo-200',
          text: 'text-indigo-600',
          button: 'bg-indigo-600 text-white hover:bg-indigo-700',
          buttonOutline: 'border-indigo-500 text-indigo-600 hover:bg-indigo-50',
        };
      case 'starsi-dorost':
        return {
          badge: 'bg-rose-600 text-white',
          softBadge: 'bg-rose-100 text-rose-700',
          light: 'bg-rose-50 border-rose-200',
          text: 'text-rose-600',
          button: 'bg-rose-600 text-white hover:bg-rose-700',
          buttonOutline: 'border-rose-500 text-rose-600 hover:bg-rose-50',
        };
      default:
        return {
          badge: 'bg-gray-500 text-white',
          softBadge: 'bg-gray-100 text-gray-700',
          light: 'bg-gray-50 border-gray-200',
          text: 'text-gray-600',
          button: 'bg-gray-500 text-white hover:bg-gray-600',
          buttonOutline: 'border-gray-500 text-gray-600 hover:bg-gray-50',
        };
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const activeCategoryStyle = getCategoryStyle(activeCategory);

  const getMatchAlbum = (match) => {
    if (!match?.galleryAlbumId) return null;
    return availableGallery.find((album) => album.id === match.galleryAlbumId) || null;
  };

  const openMatchPhotoReport = (match) => {
    const album = getMatchAlbum(match);

    if (!album) {
      alert('K tomuto zápasu zatím není napojené album fotoreportu.');
      return;
    }

    setGallerySource(album.type === 'team' ? 'team' : 'global');
    setSelectedAlbum(album);
    setSelectedPhotoIndex(null);
    setIsGalleryOpen(true);
  };

  const goToPrevPhoto = () => {
    if (!selectedAlbum || selectedPhotoIndex === null || !selectedAlbum.photos?.length) return;
    setSelectedPhotoIndex((prev) => (prev === 0 ? selectedAlbum.photos.length - 1 : prev - 1));
  };

  const goToNextPhoto = () => {
    if (!selectedAlbum || selectedPhotoIndex === null || !selectedAlbum.photos?.length) return;
    setSelectedPhotoIndex((prev) =>
      prev === selectedAlbum.photos.length - 1 ? 0 : prev + 1
    );
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].screenX;
  };

  const handleTouchEnd = (e) => {
    touchEndX.current = e.changedTouches[0].screenX;
    const diff = touchStartX.current - touchEndX.current;

    if (Math.abs(diff) < 50) return;

    if (diff > 0) {
      goToNextPhoto();
    } else {
      goToPrevPhoto();
    }
  };

  const selectTeam = (categoryId) => {
    setActiveCategory(categoryId);

    try {
      localStorage.setItem('ask-lipuvka-active-category', categoryId);
    } catch (error) {
      console.error('Nepodařilo se uložit vybranou kategorii:', error);
    }
    setShowAllTeamAlbums(false);
    setIsTeamsDropdownOpen(false);
    setIsMobileTeamsDropdownOpen(false);
    setIsMobileMenuOpen(false);

    const topSection = document.getElementById('top');
    if (topSection) {
      topSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const closeGallery = () => {
    setSelectedPhotoIndex(null);
    setSelectedAlbum(null);
    setIsGalleryOpen(false);
    setGallerySource('global');
  };

  const backFromAlbum = () => {
    setSelectedPhotoIndex(null);

    if (gallerySource === 'team') {
      setSelectedAlbum(null);
      setIsGalleryOpen(false);
      return;
    }

    setSelectedAlbum(null);
  };

  const openTeamAlbum = (album) => {
    setGallerySource('team');
    setSelectedAlbum(album);
    setSelectedPhotoIndex(null);
    setIsGalleryOpen(true);
  };

  useEffect(() => {
    if (!siteDataReady || visibleCategories.length === 0) return;
    if (visibleCategories.some((category) => category.id === activeCategory)) return;

    const nextCategory = visibleCategories[0]?.id || 'mladsi-pripravka';
    setActiveCategory(nextCategory);

    try {
      localStorage.setItem('ask-lipuvka-active-category', nextCategory);
    } catch (error) {
      console.error('Nepodařilo se uložit vybranou kategorii:', error);
    }
  }, [visibleCategories, activeCategory, siteDataReady]);

  useEffect(() => {
    if (!siteDataReady || calendarTeamFilter === 'all') return;
    if (visibleCategories.some((category) => category.id === calendarTeamFilter)) return;
    changeCalendarTeamFilter('all');
  }, [visibleCategories, calendarTeamFilter, siteDataReady]);

  useEffect(() => {
    const loadVisits = async () => {
      try {
        const visitsDocRef = doc(db, 'siteStats', 'visits');

        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const dayKey = `${yyyy}-${mm}-${dd}`;

        const dailyDocRef = doc(db, 'siteStatsDaily', dayKey);
        const uniqueStorageKey = `ask-lipuvka-unique-visit-${dayKey}`;
        const alreadyCountedUniqueToday = localStorage.getItem(uniqueStorageKey) === 'true';

        const nextCount = await runTransaction(db, async (transaction) => {
          const totalSnapshot = await transaction.get(visitsDocRef);
          const dailySnapshot = await transaction.get(dailyDocRef);

          let totalCount = 478;
          let createdAtValue = serverTimestamp();

          if (!totalSnapshot.exists()) {
            totalCount = 479;
            transaction.set(visitsDocRef, {
              count: totalCount,
              createdAt: createdAtValue,
              updatedAt: serverTimestamp(),
            });
          } else {
            const currentCount = Number(totalSnapshot.data()?.count) || 478;
            totalCount = currentCount + 1;
            transaction.update(visitsDocRef, {
              count: totalCount,
              updatedAt: serverTimestamp(),
            });
            createdAtValue = totalSnapshot.data()?.createdAt || serverTimestamp();
          }

          const currentDailyTotal = dailySnapshot.exists()
            ? Number(dailySnapshot.data()?.totalVisits) || 0
            : 0;

          const currentDailyUnique = dailySnapshot.exists()
            ? Number(dailySnapshot.data()?.uniqueVisits) || 0
            : 0;

          const dailyPayload = {
            date: dayKey,
            totalVisits: currentDailyTotal + 1,
            uniqueVisits: alreadyCountedUniqueToday
              ? currentDailyUnique
              : currentDailyUnique + 1,
            updatedAt: serverTimestamp(),
          };

          if (dailySnapshot.exists()) {
            transaction.update(dailyDocRef, dailyPayload);
          } else {
            transaction.set(dailyDocRef, {
              ...dailyPayload,
              createdAt: serverTimestamp(),
            });
          }

          return totalCount;
        });

        setVisitCount(nextCount);

        if (!alreadyCountedUniqueToday) {
          localStorage.setItem(uniqueStorageKey, 'true');
        }
      } catch (error) {
        console.error('Chyba při načítání návštěvnosti:', error);

        try {
          const snapshot = await getDoc(doc(db, 'siteStats', 'visits'));
          if (snapshot.exists()) {
            setVisitCount(Number(snapshot.data()?.count) || 478);
          }
        } catch (fallbackError) {
          console.error('Chyba při záložním načtení návštěvnosti:', fallbackError);
        }
      }
    };

    loadVisits();
  }, []);

  useEffect(() => {
    const loadFirebaseData = async () => {
      try {
        let loadedCurrentSeason = DEFAULT_CURRENT_SEASON;
        try {
          const seasonSnapshot = await getDoc(doc(db, 'siteSettings', 'season'));
          loadedCurrentSeason = seasonSnapshot.exists()
            ? seasonSnapshot.data()?.currentSeason || DEFAULT_CURRENT_SEASON
            : DEFAULT_CURRENT_SEASON;
          setCurrentSeason(loadedCurrentSeason);
          setSelectedSeason(loadedCurrentSeason);
        } catch (seasonError) {
          console.warn('Nepodařilo se načíst aktuální sezonu, používám výchozí 2025/26:', seasonError);
          setCurrentSeason(DEFAULT_CURRENT_SEASON);
          setSelectedSeason(DEFAULT_CURRENT_SEASON);
        }

        try {
          const seasonTeamsSnapshot = await getDoc(doc(db, 'seasonTeams', getSeasonDocId(loadedCurrentSeason)));
          setSeasonTeams({
            ...defaultSeasonTeams,
            ...(seasonTeamsSnapshot.exists() ? seasonTeamsSnapshot.data()?.teams || {} : {}),
          });
        } catch (seasonTeamsError) {
          console.warn('Nepodařilo se načíst týmy v sezoně:', seasonTeamsError);
          setSeasonTeams(defaultSeasonTeams);
        }

        const newsSnapshot = await getDocs(collection(db, 'news'));
        const loadedNews = newsSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const matchesSnapshot = await getDocs(collection(db, 'matches'));
        const loadedMatches = matchesSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const gallerySnapshot = await getDocs(collection(db, 'gallery'));
        const loadedGallery = gallerySnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const trainingsSnapshot = await getDocs(collection(db, 'trainings'));
        const loadedTrainings = trainingsSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const trainingBreaksSnapshot = await getDocs(collection(db, 'trainingBreaks'));
        const loadedTrainingBreaks = trainingBreaksSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const calendarEventsSnapshot = await getDocs(collection(db, 'calendarEvents'));
        const loadedCalendarEvents = calendarEventsSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        let loadedCoaches = [];
        try {
          const coachesSnapshot = await getDocs(collection(db, 'coaches'));
          loadedCoaches = coachesSnapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));
        } catch (coachesError) {
          console.warn('Nepodařilo se načíst trenéry, používám původní seznam:', coachesError);
        }

        setFirebaseNews(loadedNews);
        setFirebaseMatches(loadedMatches);
        setFirebaseGallery(loadedGallery);
        setFirebaseTrainings(loadedTrainings);
        setFirebaseTrainingBreaks(loadedTrainingBreaks);
        setFirebaseCalendarEvents(loadedCalendarEvents);
        setFirebaseCoaches(loadedCoaches);
      } catch (error) {
        console.error('Firebase chyba:', error);
      } finally {
        setSiteDataReady(true);
      }
    };

    loadFirebaseData();
  }, [defaultSeasonTeams]);

  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key !== 'Escape') return;

      if (selectedPhotoIndex !== null) {
        setSelectedPhotoIndex(null);
        return;
      }

      if (selectedAlbum) {
        if (gallerySource === 'team') {
          setSelectedAlbum(null);
          setIsGalleryOpen(false);
        } else {
          setSelectedAlbum(null);
        }
        return;
      }

      if (isGalleryOpen) {
        closeGallery();
        return;
      }

      closeRegistration();
      setIsTrainersOpen(false);
      setIsMobileMenuOpen(false);
      setClubPopupContent(null);
      setIsClubDropdownOpen(false);
      setIsTeamsDropdownOpen(false);
      setIsMobileTeamsDropdownOpen(false);
      setIsMobileClubDropdownOpen(false);
      setIsTermsOpen(false);
      setIsScheduleOpen(false);
      setSelectedCalendarEventDetail(null);
    };

    const handleClickOutside = () => {
      setIsClubDropdownOpen(false);
      setIsTeamsDropdownOpen(false);
    };

    const handleArrowKeys = (event) => {
      if (selectedPhotoIndex === null) return;

      if (event.key === 'ArrowLeft') {
        goToPrevPhoto();
      }

      if (event.key === 'ArrowRight') {
        goToNextPhoto();
      }
    };

    window.addEventListener('keydown', handleEsc);
    window.addEventListener('keydown', handleArrowKeys);
    document.addEventListener('click', handleClickOutside);

    return () => {
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('keydown', handleArrowKeys);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [selectedPhotoIndex, selectedAlbum, isGalleryOpen, gallerySource, isRegistrationPage]);

  useEffect(() => {
    const shouldLock =
      isRegistrationOpen ||
      isTrainersOpen ||
      isMobileMenuOpen ||
      clubPopupContent ||
      isGalleryOpen ||
      selectedPhoto ||
      selectedNewsImage ||
      selectedCalendarEventDetail ||
      isTermsOpen ||
      isScheduleOpen;

    document.body.style.overflow = shouldLock ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [
    isRegistrationOpen,
    isTrainersOpen,
    isMobileMenuOpen,
    clubPopupContent,
    isGalleryOpen,
    selectedPhoto,
    selectedNewsImage,
    selectedCalendarEventDetail,
    isTermsOpen,
    isScheduleOpen,
  ]);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('ask-lipuvka-theme', theme);

    return () => {
      document.documentElement.style.colorScheme = '';
    };
  }, [theme]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ typ: 'registrace', ...data }),
      });

      if (!response.ok) {
        throw new Error('Nepodařilo se odeslat formulář.');
      }

      alert('Registrace byla odeslána');
      e.target.reset();
      setTermsAccepted(false);
      closeRegistration();
    } catch (err) {
      alert('Chyba při odesílání');
      console.error(err);
    }
  };

  const handleSubmitPodnet = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ typ: 'podnet', ...data }),
      });

      if (!response.ok) {
        throw new Error('Nepodařilo se odeslat podnět.');
      }

      alert('Podnět byl odeslán');
      e.target.reset();
      setClubPopupContent(null);
    } catch (err) {
      alert('Chyba při odesílání');
      console.error(err);
    }
  };

  const openRegistration = () => {
    setIsMobileMenuOpen(false);
    setIsMobileClubDropdownOpen(false);
    setIsMobileTeamsDropdownOpen(false);
    setIsRegistrationOpen(true);
    navigate('/registrace');
  };

  const closeRegistration = () => {
    setIsRegistrationOpen(false);
    setIsTermsOpen(false);

    if (isRegistrationPage) {
      navigate('/');
    }
  };

  const openTrainers = () => {
    setIsMobileMenuOpen(false);
    setIsMobileClubDropdownOpen(false);
    setIsMobileTeamsDropdownOpen(false);
    setIsTrainersOpen(true);
  };

  const openGallery = () => {
    setIsMobileMenuOpen(false);
    setIsMobileClubDropdownOpen(false);
    setIsMobileTeamsDropdownOpen(false);
    setGallerySource('global');
    setIsGalleryOpen(true);
    setSelectedAlbum(null);
    setSelectedPhotoIndex(null);
  };

  const openClubPopup = (content) => {
    setClubPopupContent(content);
    setOpenFaqIndex(null);
    setIsClubDropdownOpen(false);
    setIsMobileMenuOpen(false);
    setIsMobileClubDropdownOpen(false);
    setIsMobileTeamsDropdownOpen(false);
  };

  const openRecruitmentFromPopup = () => {
    setClubPopupContent(null);
    openRegistration();
  };

  const renderMatchCard = (m, showResult = true) => {
    const isToday = isSameDay(parseMatchDate(m.date), todayStart);
    const isPlayed = parseMatchDate(m.date) < todayStart;
    const categoryStyle = getCategoryStyle(m.category);
    const hasPhotoReport = isPlayed && Boolean(getMatchAlbum(m));
    const matchType = getMatchType(m.matchType);

    const firstPlayedResult = m.result1?.trim();
    const secondPlayedResult = m.result2?.trim();
    const label1 = m.matchLabel1?.trim() || '1. blok';
    const label2 = m.matchLabel2?.trim() || '2. blok';

    return (
      <div
        key={m.id || `${m.date}-${m.opponent}`}
        className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
          isToday
            ? theme === 'dark'
              ? 'border-green-500 bg-green-950/40 ring-2 ring-green-600/40 shadow-lg shadow-black/30'
              : 'border-green-500 bg-green-50 ring-2 ring-green-300 shadow-lg'
            : categoryPanelThemeClass(categoryStyle)
        }`}
      >
        <button
          type="button"
          onClick={() => m.id && navigate(`/zapas/${m.id}`)}
          className="w-full text-left"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <OpponentLogos match={m} />
                <div className={`flex flex-wrap items-center gap-2 text-lg font-bold ${mainTextClass}`}>
                  <span>
                    {m.home ? `ASK Lipůvka vs. ${m.opponent}` : `${m.opponent} vs. ASK Lipůvka`}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${categoryStyle.badge}`}>
                    {getCategoryShortLabel(m.category)}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${getMatchTypeBadgeClass(matchType)}`} title={matchType.label}>
                    {matchType.icon} {matchType.shortLabel}
                  </span>
                </div>

                {isToday && (
                  <span className="animate-pulse rounded-full bg-green-600 px-4 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-md">
                    DNES
                  </span>
                )}
              </div>

              <div className={`mt-1 text-sm ${softMutedTextClass}`}>
                {m.date} • {m.time} • {m.home ? 'Domácí zápas' : 'Venkovní zápas'}
                {m.venue ? ` • ${m.venue}` : ''}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  theme === 'dark'
                    ? m.home
                      ? 'bg-green-500/15 text-green-200 ring-1 ring-green-500/20'
                      : 'bg-red-500/15 text-red-200 ring-1 ring-red-500/20'
                    : m.home
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-600'
                }`}
              >
                {m.home ? 'Domácí' : 'Venkovní'}
              </span>

              {showResult && (
                <div className="flex flex-col gap-2 text-right">
                  {firstPlayedResult && (
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${theme === 'dark' ? 'bg-white/10 text-slate-200' : 'bg-gray-100 text-gray-700'}`}>
                      {label1}: {firstPlayedResult}
                    </span>
                  )}
                  {secondPlayedResult && (
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${theme === 'dark' ? 'bg-white/10 text-slate-200' : 'bg-gray-100 text-gray-700'}`}>
                      {label2}: {secondPlayedResult}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </button>

        {hasPhotoReport && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openMatchPhotoReport(m)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition hover:scale-105 hover:shadow-md ${categoryStyle.button}`}
            >
              Fotky
            </button>
          </div>
        )}
      </div>
    );
  };


  const getCalendarEventDetailData = (event) => {
    if (!event) return null;
    const rawEvent = event.event || event;
    const eventDate = event.start || parseCalendarEventDate(rawEvent);
    const isAllTeams = (rawEvent.category || event.category) === 'all';
    const teamLabel = event.teamLabel || (isAllTeams ? 'Všechny týmy' : getCategoryLabel(rawEvent.category || event.category));
    const timeText = event.time || (rawEvent.timeFrom && rawEvent.timeTo
      ? `${rawEvent.timeFrom}–${rawEvent.timeTo}`
      : rawEvent.timeFrom || 'čas bude doplněn');

    return {
      title: rawEvent.title || event.title || 'Událost',
      date: eventDate,
      timeText,
      place: rawEvent.place || event.place || '',
      note: rawEvent.note || event.note || '',
      teamLabel,
      googleUrl: event.googleUrl || buildCalendarEventGoogleCalendarUrl({
        title: rawEvent.title || event.title || 'Událost',
        start: eventDate,
        end: event.end || new Date(eventDate.getTime() + 90 * 60 * 1000),
        teamLabel,
        note: rawEvent.note || event.note || '',
        place: rawEvent.place || event.place || '',
      }),
    };
  };

  const openCalendarEventDetail = (event) => {
    const detail = getCalendarEventDetailData(event);
    if (detail) setSelectedCalendarEventDetail(detail);
  };

  const renderCalendarEventCard = (event) => {
    const eventDate = parseCalendarEventDate(event);
    const isToday = isSameDay(eventDate, todayStart);
    const isAllTeams = event.category === 'all';
    const categoryStyle = isAllTeams ? activeCategoryStyle : getCategoryStyle(event.category);
    const teamLabel = isAllTeams ? 'Všechny týmy' : getCategoryShortLabel(event.category);
    const timeText = event.timeFrom && event.timeTo
      ? `${event.timeFrom}–${event.timeTo}`
      : event.timeFrom || 'čas bude doplněn';

    return (
      <button
        type="button"
        key={`event-card-${event.id || `${event.date}-${event.title}`}`}
        onClick={() => openCalendarEventDetail(event)}
        className={`w-full rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
          isToday
            ? theme === 'dark'
              ? 'border-green-500 bg-green-950/40 ring-2 ring-green-600/40 shadow-lg shadow-black/30'
              : 'border-green-500 bg-green-50 ring-2 ring-green-300 shadow-lg'
            : categoryPanelThemeClass(categoryStyle)
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className={`flex flex-wrap items-center gap-2 text-lg font-bold ${mainTextClass}`}>
                <span>{event.title || 'Událost'}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${isAllTeams ? 'bg-emerald-600 text-white' : categoryStyle.badge}`}>
                  {teamLabel}
                </span>
                <span className="rounded-full bg-yellow-500/20 px-2 py-0.5 text-xs font-bold text-yellow-200">
                  Událost
                </span>
              </div>

              {isToday && (
                <span className="animate-pulse rounded-full bg-green-600 px-4 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-md">
                  DNES
                </span>
              )}
            </div>

            <div className={`mt-1 text-sm ${softMutedTextClass}`}>
              {eventDate.toLocaleDateString('cs-CZ')} • {timeText}
              {event.place ? ` • ${event.place}` : ''}
            </div>

            {event.note && (
              <div className={`mt-2 text-sm ${softMutedTextClass}`}>
                {event.note}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${theme === 'dark' ? 'bg-yellow-500/15 text-yellow-100 ring-1 ring-yellow-500/20' : 'bg-yellow-100 text-yellow-800'}`}>
              Akce
            </span>
          </div>
        </div>
      </button>
    );
  };


  const renderLatestPlayedHighlight = (m) => {
    if (!m) return null;

    const categoryStyle = getCategoryStyle(m.category);
    const album = getMatchAlbum(m);
    const hasPhotoReport = Boolean(album);
    const coverSrc = album?.cover || album?.photos?.[0] || '/field.png';

    const firstPlayedResult = m.result1?.trim();
    const secondPlayedResult = m.result2?.trim();
    const label1 = m.matchLabel1?.trim() || '1. blok';
    const label2 = m.matchLabel2?.trim() || '2. blok';

    const articlePreview = m.article?.trim()
      ? `${m.article.trim().slice(0, 190)}${m.article.trim().length > 190 ? '…' : ''}`
      : 'Klikni na detail zápasu a zobraz si výsledek, report i fotky.';

    return (
      <div className={`mb-6 overflow-hidden rounded-3xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${categoryPanelThemeClass(activeCategoryStyle)}`}>
        <button
          type="button"
          onClick={() => m.id && navigate(`/zapas/${m.id}`)}
          className="block w-full text-left"
        >
          <div className="grid gap-5 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch">
            <div className="relative min-h-[220px] overflow-hidden rounded-[1.35rem] bg-gray-100 lg:min-h-[260px]">
              {isVideoFile(coverSrc) ? (
                <video
                  src={coverSrc}
                  className="absolute inset-0 h-full w-full object-cover"
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img
                  src={coverSrc}
                  alt={m.home ? `ASK Lipůvka vs. ${m.opponent}` : `${m.opponent} vs. ASK Lipůvka`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-green-600 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-md">
                  Poslední odehraný zápas
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-bold shadow-sm ${categoryStyle.badge}`}>
                  {getCategoryShortLabel(m.category)}
                </span>
              </div>

              <div className="absolute bottom-0 left-0 w-full p-4 text-white md:p-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    {m.date}
                  </span>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    {m.home ? 'Domácí' : 'Venkovní'}
                  </span>
                </div>

                <h3 className="text-xl font-black leading-tight drop-shadow md:text-3xl">
                  {m.home ? `ASK Lipůvka vs. ${m.opponent}` : `${m.opponent} vs. ASK Lipůvka`}
                </h3>

                <div className="mt-3">
                  <OpponentLogos match={m} size="lg" />
                </div>

                <div className="mt-2 text-sm text-white/90 md:text-base">
                  {m.time} • {m.venue || (m.home ? 'Lipůvka' : 'bude doplněno')}
                </div>
              </div>
            </div>

            <div className={`flex flex-col justify-between rounded-[1.35rem] p-5 shadow-sm ring-1 md:p-6 ${theme === 'dark' ? 'bg-white/5 ring-emerald-900/45' : 'bg-white/82 ring-white/70'}`}>
              <div>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${categoryStyle.softBadge}`}>
                    Odehráno
                  </span>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold shadow-sm ${theme === 'dark' ? 'bg-white/10 text-slate-300' : 'bg-white text-gray-600'}`}>
                    Klikni kamkoliv pro detail zápasu
                  </span>
                </div>

                <p className={`leading-7 ${mutedTextClass}`}>
                  {articlePreview}
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {firstPlayedResult && (
                  <div className={`rounded-2xl border p-4 shadow-sm ${theme === 'dark' ? 'border-green-500/20 bg-green-500/10' : 'border-green-200 bg-green-50'}`}>
                    <div className={`mb-1 text-xs font-bold uppercase tracking-wide ${theme === 'dark' ? 'text-green-300' : 'text-green-700'}`}>
                      {label1}
                    </div>
                    <div className={`text-2xl font-black md:text-3xl ${mainTextClass}`}>
                      {firstPlayedResult}
                    </div>
                  </div>
                )}

                {secondPlayedResult && (
                  <div className={`rounded-2xl border p-4 shadow-sm ${theme === 'dark' ? 'border-green-500/20 bg-green-500/10' : 'border-green-200 bg-green-50'}`}>
                    <div className={`mb-1 text-xs font-bold uppercase tracking-wide ${theme === 'dark' ? 'text-green-300' : 'text-green-700'}`}>
                      {label2}
                    </div>
                    <div className={`text-2xl font-black md:text-3xl ${mainTextClass}`}>
                      {secondPlayedResult}
                    </div>
                  </div>
                )}

                {!firstPlayedResult && !secondPlayedResult && (
                  <div className={`rounded-2xl border p-4 text-sm font-semibold shadow-sm sm:col-span-2 ${theme === 'dark' ? 'border-green-500/20 bg-green-500/10 text-slate-200' : 'border-green-200 bg-green-50 text-gray-700'}`}>
                    Výsledek je v detailu zápasu.
                  </div>
                )}
              </div>
            </div>
          </div>
        </button>

        {hasPhotoReport && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openMatchPhotoReport(m);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition hover:scale-105 hover:shadow-md ${categoryStyle.button}`}
            >
              Fotky
            </button>
          </div>
        )}
      </div>
    );
  };


  const renderAlbumCover = (album) => {
    const coverSrc = album.cover || album.photos?.[0] || '/field.png';

    if (isVideoFile(coverSrc)) {
      return (
        <div className="relative h-56 w-full overflow-hidden bg-black">
          <video
            src={coverSrc}
            className="h-full w-full object-cover"
            muted
            playsInline
            preload="metadata"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-gray-900">
              ▶ Video
            </div>
          </div>
        </div>
      );
    }

    return <img src={coverSrc} alt={album.title} className="h-56 w-full object-cover" />;
  };

  const renderGalleryThumb = (media, index, title) => {
    if (isVideoFile(media)) {
      return (
        <button
          type="button"
          key={`${media}-${index}`}
          onClick={() => setSelectedPhotoIndex(index)}
          className="overflow-hidden rounded-2xl bg-black"
        >
          <div className="relative">
            <video
              src={media}
              className="h-40 w-full rounded-2xl object-cover transition hover:scale-105"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <div className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-gray-900">
                ▶ Přehrát
              </div>
            </div>
          </div>
        </button>
      );
    }

    return (
      <button
        type="button"
        key={`${media}-${index}`}
        onClick={() => setSelectedPhotoIndex(index)}
        className="overflow-hidden rounded-2xl"
      >
        <img
          src={media}
          alt={`${title} ${index + 1}`}
          className="h-40 w-full rounded-2xl object-cover transition hover:scale-105"
        />
      </button>
    );
  };

  const formatReadableDate = (date) =>
    date.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });

  const formatShortDate = (date) =>
    date.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });

  const getMonday = (date) => {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = result.getDay() || 7;
    result.setDate(result.getDate() - day + 1);
    return result;
  };

  const getCalendarRange = () => {
    if (calendarView === 'day') {
      const start = new Date(calendarCursorDate.getFullYear(), calendarCursorDate.getMonth(), calendarCursorDate.getDate());
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return { start, end };
    }

    if (calendarView === 'week') {
      const start = getMonday(calendarCursorDate);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return { start, end };
    }

    const start = new Date(calendarCursorDate.getFullYear(), calendarCursorDate.getMonth(), 1);
    const end = new Date(calendarCursorDate.getFullYear(), calendarCursorDate.getMonth() + 1, 1);
    return { start, end };
  };

  const calendarRange = getCalendarRange();

  const getTrainingDateTime = (date, timeValue) => {
    const time = parseTrainingTime(timeValue) || { hours: 17, minutes: 0 };
    const result = new Date(date);
    result.setHours(time.hours, time.minutes, 0, 0);
    return result;
  };

  const buildTrainingOccurrenceGoogleCalendarUrl = (event) => {
    const start = event.start;
    const end = event.end;
    const dates = `${formatCalendarDate(start)}T${padCalendarNumber(start.getHours())}${padCalendarNumber(start.getMinutes())}00/${formatCalendarDate(end)}T${padCalendarNumber(end.getHours())}${padCalendarNumber(end.getMinutes())}00`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates,
      ctz: 'Europe/Prague',
      details: [
        `Tým: ${event.teamLabel}`,
        event.note ? `Poznámka / místo: ${event.note}` : '',
      ].filter(Boolean).join('\n'),
      location: event.note || 'Lipůvka',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };


  const buildCalendarEventGoogleCalendarUrl = (event) => {
    const start = event.start;
    const end = event.end;
    const dates = `${formatCalendarDate(start)}T${padCalendarNumber(start.getHours())}${padCalendarNumber(start.getMinutes())}00/${formatCalendarDate(end)}T${padCalendarNumber(end.getHours())}${padCalendarNumber(end.getMinutes())}00`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates,
      ctz: 'Europe/Prague',
      details: [
        'Typ: Událost ASK Lipůvka',
        event.teamLabel ? `Tým: ${event.teamLabel}` : '',
        event.note ? `Poznámka: ${event.note}` : '',
      ].filter(Boolean).join('\n'),
      location: event.place || event.note || 'Lipůvka',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const toBreakDateKey = (value) => String(value || '').replace(/-/g, '');

  const isTrainingCancelledByBreak = (training, date) => {
    const dayKey = formatCalendarDate(date);

    return availableTrainingBreaks.some((item) => {
      if (item.category !== 'all' && item.category !== training.category) return false;
      const fromKey = toBreakDateKey(item.dateFrom);
      const toKey = toBreakDateKey(item.dateTo || item.dateFrom);
      if (!fromKey || !toKey) return false;
      return dayKey >= fromKey && dayKey <= toKey;
    });
  };

  const calendarEvents = useMemo(() => {
    const events = [];
    const matchDayKeys = new Set();
    const rangeStart = calendarRange.start;
    const rangeEnd = calendarRange.end;

    calendarMatches.forEach((match) => {
      if (calendarTeamFilter !== 'all' && match.category !== calendarTeamFilter) return;
      const start = parseMatchDate(match.date);
      if (start < rangeStart || start >= rangeEnd) return;
      const dateKey = `${match.category}-${formatCalendarDate(start)}`;
      matchDayKeys.add(dateKey);
      const firstTime = parseFirstMatchTime(match.time);
      if (firstTime) start.setHours(firstTime.hours, firstTime.minutes, 0, 0);
      const end = new Date(start.getTime() + 90 * 60 * 1000);
      const categoryStyle = getCategoryStyle(match.category);
      events.push({
        id: `match-${match.id || match.date}-${match.opponent}`,
        type: 'match',
        title: match.home ? `ASK Lipůvka – ${match.opponent}` : `${match.opponent} – ASK Lipůvka`,
        category: match.category,
        teamLabel: getCategoryShortLabel(match.category),
        date: new Date(start.getFullYear(), start.getMonth(), start.getDate()),
        start,
        end,
        time: match.time || 'čas bude doplněn',
        note: match.venue || (match.home ? 'Lipůvka' : ''),
        badge: categoryStyle.badge,
        button: categoryStyle.button,
        googleUrl: buildGoogleCalendarUrl(match),
        match,
      });
    });

    availableTrainings.forEach((training) => {
      if (calendarTeamFilter !== 'all' && training.category !== calendarTeamFilter) return;
      const target = Number(training.weekday) === 7 ? 0 : Number(training.weekday);
      if (!Number.isFinite(target)) return;
      const current = new Date(rangeStart);
      current.setHours(0, 0, 0, 0);
      while (current < rangeEnd) {
        if (current.getDay() === target) {
          if (!isTrainingActiveOnDate(training, current)) {
            current.setDate(current.getDate() + 1);
            continue;
          }
          const dateKey = `${training.category}-${formatCalendarDate(current)}`;
          if (matchDayKeys.has(dateKey) || isTrainingCancelledByBreak(training, current)) {
            current.setDate(current.getDate() + 1);
            continue;
          }
          const start = getTrainingDateTime(current, training.timeFrom);
          const end = getTrainingDateTime(current, training.timeTo);
          if (end <= start) end.setTime(start.getTime() + 90 * 60 * 1000);
          const categoryStyle = getCategoryStyle(training.category);
          const event = {
            id: `training-${training.id}-${formatCalendarDate(current)}`,
            type: 'training',
            title: `Trénink ${getCategoryShortLabel(training.category)}`,
            category: training.category,
            teamLabel: getCategoryShortLabel(training.category),
            date: new Date(current.getFullYear(), current.getMonth(), current.getDate()),
            start,
            end,
            time: `${training.timeFrom}–${training.timeTo}`,
            note: training.note || '',
            badge: categoryStyle.softBadge,
            button: categoryStyle.button,
          };
          event.googleUrl = buildTrainingOccurrenceGoogleCalendarUrl(event);
          events.push(event);
        }
        current.setDate(current.getDate() + 1);
      }
    });

    availableCalendarEvents.forEach((item) => {
      if (calendarTeamFilter !== 'all' && item.category !== 'all' && item.category !== calendarTeamFilter) return;
      if (!item.date) return;
      const start = new Date(item.date);
      if (Number.isNaN(start.getTime())) return;
      if (item.timeFrom) {
        const startTime = parseTrainingTime(item.timeFrom);
        if (startTime) start.setHours(startTime.hours, startTime.minutes, 0, 0);
      } else {
        start.setHours(9, 0, 0, 0);
      }
      if (start < rangeStart || start >= rangeEnd) return;
      const end = new Date(start);
      const endTime = parseTrainingTime(item.timeTo);
      if (endTime) end.setHours(endTime.hours, endTime.minutes, 0, 0);
      if (!endTime || end <= start) end.setTime(start.getTime() + 90 * 60 * 1000);
      const isAllTeams = item.category === 'all';
      const categoryStyle = isAllTeams ? null : getCategoryStyle(item.category);
      const event = {
        id: `event-${item.id}`,
        type: 'event',
        title: item.title || 'Událost',
        category: item.category || 'all',
        teamLabel: isAllTeams ? 'ASK' : getCategoryShortLabel(item.category),
        date: new Date(start.getFullYear(), start.getMonth(), start.getDate()),
        start,
        end,
        time: item.timeFrom && item.timeTo ? `${item.timeFrom}–${item.timeTo}` : item.timeFrom || 'čas bude doplněn',
        note: item.note || item.place || '',
        place: item.place || '',
        badge: isAllTeams ? 'bg-emerald-100 text-emerald-700' : categoryStyle.softBadge,
        button: isAllTeams ? 'bg-emerald-600 text-white hover:bg-emerald-700' : categoryStyle.button,
      };
      event.googleUrl = buildCalendarEventGoogleCalendarUrl(event);
      events.push(event);
    });

    return events.sort((a, b) => a.start - b.start || a.title.localeCompare(b.title, 'cs'));
  }, [calendarMatches, availableTrainings, availableTrainingBreaks, availableCalendarEvents, calendarView, calendarCursorDate, calendarTeamFilter]);

  const calendarTitle = useMemo(() => {
    if (calendarView === 'day') return formatReadableDate(calendarCursorDate);
    if (calendarView === 'week') {
      const start = getMonday(calendarCursorDate);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      return `${formatShortDate(start)} – ${formatReadableDate(end)}`;
    }
    return calendarCursorDate.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' });
  }, [calendarView, calendarCursorDate]);

  const moveCalendar = (direction) => {
    setCalendarCursorDate((current) => {
      const next = new Date(current);
      if (calendarView === 'day') next.setDate(next.getDate() + direction);
      if (calendarView === 'week') next.setDate(next.getDate() + direction * 7);
      if (calendarView === 'month') next.setMonth(next.getMonth() + direction);
      return next;
    });
  };

  const monthGridDays = useMemo(() => {
    const first = new Date(calendarCursorDate.getFullYear(), calendarCursorDate.getMonth(), 1);
    const start = getMonday(first);
    const days = [];
    for (let i = 0; i < 42; i += 1) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  }, [calendarCursorDate]);

  const getEventsForDay = (date) => calendarEvents.filter((event) => isSameDay(event.date, date));

  const changeCalendarView = (view) => {
    setCalendarView(view);
    try {
      localStorage.setItem('ask-lipuvka-calendar-view', view);
    } catch (error) {
      console.error('Nepodařilo se uložit zobrazení kalendáře:', error);
    }
  };

  const changeCalendarTeamFilter = (teamId) => {
    setCalendarTeamFilter(teamId);
    try {
      localStorage.setItem('ask-lipuvka-calendar-team-filter', teamId);
    } catch (error) {
      console.error('Nepodařilo se uložit filtr kalendáře:', error);
    }
  };

  useEffect(() => {
    if (!isCalendarPage) return;

    const params = new URLSearchParams(location.search);
    const requestedTeam = params.get('tym') || params.get('team');
    if (!requestedTeam) return;

    const normalizedTeam = String(requestedTeam).trim().toLowerCase();
    const matchedCategory = categories.find((category) => (
      category.id.toLowerCase() === normalizedTeam ||
      category.shortLabel.toLowerCase() === normalizedTeam
    ));

    if (normalizedTeam === 'all') {
      changeCalendarTeamFilter('all');
      return;
    }

    if (matchedCategory) {
      changeCalendarTeamFilter(matchedCategory.id);
    }
  }, [isCalendarPage, location.search]);

  const openTeamCalendar = () => {
    navigate(`/kalendar?tym=${activeCategory}`);
  };

  const calendarFilterOptions = useMemo(() => [
    { id: 'all', label: 'Všechny týmy', shortLabel: 'Vše' },
    ...visibleCategories.map((category) => ({
      id: category.id,
      label: category.label,
      shortLabel: category.shortLabel,
    })),
  ], [visibleCategories]);

  const calendarDayNames = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

  const renderEventPill = (event, compact = false) => {
    const canOpenDetail = event.type === 'event';

    return (
      <div
        key={event.id}
        role={canOpenDetail ? 'button' : undefined}
        tabIndex={canOpenDetail ? 0 : undefined}
        onClick={canOpenDetail ? () => openCalendarEventDetail(event) : undefined}
        onKeyDown={canOpenDetail ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openCalendarEventDetail(event);
          }
        } : undefined}
        className={`rounded-xl border p-2 text-left ${canOpenDetail ? 'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-md' : ''} ${theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-green-100 bg-white/85'}`}
      >
      <div className="mb-1 flex flex-wrap items-center gap-1">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${event.badge}`}>
          {event.teamLabel}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${event.type === 'training' ? 'bg-blue-100 text-blue-700' : event.type === 'event' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'}`}>
          {event.type === 'training' ? 'Trénink' : event.type === 'event' ? 'Událost' : 'Zápas'}
        </span>
      </div>
      <div className={`font-bold ${compact ? 'text-xs' : 'text-sm'} ${mainTextClass}`}>{event.title}</div>
      <div className={`text-xs ${softMutedTextClass}`}>{event.time}</div>
      {event.note && !compact && <div className={`mt-1 text-xs ${softMutedTextClass}`}>{event.note}</div>}
      {!compact && (
        <a href={event.googleUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="mt-2 inline-flex rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-gray-700 shadow-sm">
          📅 Přidat do Google kalendáře
        </a>
      )}
      </div>
    );
  };

  const renderCalendarPage = () => (
    <main className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14">
      <div className={`rounded-3xl border p-5 shadow-sm md:p-8 ${theme === 'dark' ? 'border-emerald-900/45 bg-[#0d1715]' : 'border-green-100 bg-green-50/60'}`}>
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 text-sm font-semibold uppercase tracking-wide text-green-600">Kalendář</div>
            <h1 className={theme === 'dark' ? 'text-3xl font-black text-white md:text-4xl' : 'text-3xl font-black text-green-700 md:text-4xl'}>
              Tréninky, zápasy a události
            </h1>
            <p className={`mt-2 max-w-2xl ${mutedTextClass}`}>
              Přehled všech týmů v kalendáři včetně jednorázových akcí.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              ['month', 'Měsíc'],
              ['week', 'Týden'],
              ['day', 'Den'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => changeCalendarView(id)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${calendarView === id ? 'bg-green-600 text-white shadow-sm' : theme === 'dark' ? 'bg-white/10 text-slate-200 hover:bg-white/15' : 'bg-white text-gray-700 hover:bg-green-50'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={`mb-5 rounded-3xl border p-4 ${theme === 'dark' ? 'border-emerald-900/45 bg-white/5' : 'border-green-100 bg-white/75'}`}>
          <div className={`mb-3 text-xs font-black uppercase tracking-wide ${softMutedTextClass}`}>Filtr podle týmu</div>
          <div className="flex flex-wrap gap-2">
            {calendarFilterOptions.map((option) => {
              const active = calendarTeamFilter === option.id;
              const style = option.id === 'all' ? null : getCategoryStyle(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => changeCalendarTeamFilter(option.id)}
                  className={`rounded-full px-4 py-2 text-sm font-black transition ${
                    active
                      ? option.id === 'all'
                        ? 'bg-green-600 text-white shadow-sm'
                        : style.button
                      : theme === 'dark'
                        ? 'bg-white/10 text-slate-200 hover:bg-white/15'
                        : 'bg-white text-gray-700 hover:bg-green-50'
                  }`}
                  title={option.label}
                >
                  {option.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => moveCalendar(-1)} className={`rounded-xl px-4 py-2 font-bold ${theme === 'dark' ? 'bg-white/10 text-white' : 'bg-white text-gray-800'}`}>←</button>
            <button type="button" onClick={() => setCalendarCursorDate(todayStart)} className={`rounded-xl px-4 py-2 font-bold ${theme === 'dark' ? 'bg-white/10 text-white' : 'bg-white text-gray-800'}`}>Dnes</button>
            <button type="button" onClick={() => moveCalendar(1)} className={`rounded-xl px-4 py-2 font-bold ${theme === 'dark' ? 'bg-white/10 text-white' : 'bg-white text-gray-800'}`}>→</button>
          </div>
          <h2 className={`text-xl font-black capitalize md:text-2xl ${mainTextClass}`}>{calendarTitle}</h2>
        </div>

        {calendarView === 'month' && (
          <div className={`overflow-hidden rounded-3xl border ${theme === 'dark' ? 'border-emerald-900/45' : 'border-green-100'}`}>
            <div className={`grid grid-cols-7 ${theme === 'dark' ? 'bg-white/5' : 'bg-green-100/70'}`}>
              {calendarDayNames.map((day) => (
                <div key={day} className={`p-2 text-center text-xs font-black uppercase tracking-wide ${softMutedTextClass}`}>{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-7">
              {monthGridDays.map((day) => {
                const dayEvents = getEventsForDay(day);
                const inMonth = day.getMonth() === calendarCursorDate.getMonth();
                return (
                  <div key={day.toISOString()} className={`min-h-[150px] border p-2 ${theme === 'dark' ? 'border-emerald-900/25 bg-[#0b1512]' : 'border-green-50 bg-white'} ${!inMonth ? 'opacity-45' : ''}`}>
                    <div className={`mb-2 text-sm font-black ${mainTextClass}`}>{day.getDate()}.</div>
                    <div className="space-y-2">
                      {dayEvents.slice(0, 4).map((event) => renderEventPill(event, true))}
                      {dayEvents.length > 4 && <div className={`text-xs font-bold ${softMutedTextClass}`}>+ {dayEvents.length - 4} další</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {calendarView !== 'month' && (
          <div className="space-y-4">
            {(calendarView === 'week'
              ? Array.from({ length: 7 }, (_, index) => {
                  const day = getMonday(calendarCursorDate);
                  day.setDate(day.getDate() + index);
                  return day;
                })
              : [calendarCursorDate]
            ).map((day) => {
              const dayEvents = getEventsForDay(day);
              return (
                <div key={day.toISOString()} className={`rounded-3xl border p-4 ${theme === 'dark' ? 'border-emerald-900/45 bg-[#111f1c]' : 'border-green-100 bg-white'}`}>
                  <h3 className={`mb-3 text-lg font-black capitalize ${mainTextClass}`}>{day.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                  {dayEvents.length > 0 ? (
                    <div className="grid gap-3 md:grid-cols-2">{dayEvents.map((event) => renderEventPill(event))}</div>
                  ) : (
                    <div className={`rounded-2xl p-4 ${mutedBoxThemeClass}`}>Žádný trénink, zápas ani událost.</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );

  const categoryPanelThemeClass = (style) =>
    theme === 'dark'
      ? 'border-emerald-900/50 bg-[#0d1715] text-slate-100 shadow-black/30'
      : style.light;

  const cardThemeClass =
    theme === 'dark'
      ? 'border border-emerald-900/45 bg-[#111f1c] text-slate-100 shadow-black/20'
      : 'border border-green-100 bg-white text-gray-900 shadow-sm';

  const softCardThemeClass =
    theme === 'dark'
      ? 'border border-emerald-900/45 bg-white/5 text-slate-200 shadow-black/20'
      : 'border border-green-100 bg-white text-gray-600 shadow-sm';

  const mutedBoxThemeClass =
    theme === 'dark'
      ? 'border border-emerald-900/45 bg-white/5 text-slate-300'
      : 'bg-gray-100 text-gray-600';

  const mainTextClass = theme === 'dark' ? 'text-slate-100' : 'text-gray-900';
  const mutedTextClass = theme === 'dark' ? 'text-slate-300' : 'text-gray-700';
  const softMutedTextClass = theme === 'dark' ? 'text-slate-400' : 'text-gray-500';

  if (!siteDataReady) {
    return (
      <div
        className="app-loading"
        style={{ minHeight: '100vh', background: theme === 'dark' ? '#07110f' : '#ffffff' }}
      />
    );
  }

  if (isCalendarPage) {
    return (
      <div className={theme === 'dark' ? 'min-h-screen bg-[#07110f] text-slate-100' : 'min-h-screen bg-white text-gray-900'}>
        <header className={theme === 'dark' ? 'sticky top-0 z-20 border-b border-emerald-900/40 bg-[#07110f]/92 backdrop-blur' : 'sticky top-0 z-20 border-b bg-white/90 backdrop-blur'}>
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <button type="button" onClick={() => navigate('/')} className="flex items-center gap-3">
              <img src="/logo.png" alt="logo" className="h-10 w-10 rounded-full" />
              <div className="text-lg font-bold text-green-600 md:text-xl">ASK Lipůvka – mládež</div>
            </button>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => navigate('/')} className={`rounded-xl px-4 py-2 text-sm font-bold ${theme === 'dark' ? 'bg-white/10 text-white' : 'bg-green-50 text-green-700'}`}>
                Zpět na web
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className={`rounded-full px-3 py-2 text-sm font-semibold transition ${theme === 'dark' ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
            </div>
          </div>
        </header>
        {renderCalendarPage()}
        <footer className={`py-8 text-center ${softMutedTextClass}`}>
          © {new Date().getFullYear()} ASK Lipůvka mládež
        </footer>
      </div>
    );
  }

  return (
    <div className={theme === 'dark' ? 'min-h-screen bg-[#07110f] text-slate-100' : 'min-h-screen bg-white text-gray-900'}>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }

        @keyframes hintBounce {
          0%, 100% { transform: translateY(0); opacity: 0.85; }
          50% { transform: translateY(6px); opacity: 1; }
        }
      `}</style>

      <header className={theme === 'dark' ? 'sticky top-0 z-20 border-b border-emerald-900/40 bg-[#07110f]/92 backdrop-blur' : 'sticky top-0 z-20 border-b bg-white/90 backdrop-blur'}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="#top" className="flex items-center gap-3">
            <img src="/logo.png" alt="logo" className="h-10 w-10 rounded-full" />
            <div className="text-lg font-bold text-green-600 md:text-xl">
              ASK Lipůvka – mládež
            </div>
          </a>

          <div className="hidden items-center gap-6 md:flex">
            <nav className="flex items-center gap-6 text-sm">
              <a href="#novinky" className="hover:text-green-600">Novinky</a>
              <a href="#zapasy" className="hover:text-green-600">Zápasy</a>
              <button type="button" onClick={() => navigate('/kalendar')} className="hover:text-green-600">Kalendář</button>

            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setIsTeamsDropdownOpen((prev) => {
                    const next = !prev;
                    if (next) setIsClubDropdownOpen(false);
                    return next;
                  });
                }}
                className="hover:text-green-600"
              >
                Týmy ▼
              </button>

              {isTeamsDropdownOpen && (
                <div className={theme === 'dark' ? 'absolute left-0 top-full mt-2 min-w-[220px] rounded-2xl border border-emerald-900/45 bg-[#0d1715] p-2 shadow-xl' : 'absolute left-0 top-full mt-2 min-w-[220px] rounded-2xl border border-gray-200 bg-white p-2 shadow-xl'}>
                  {visibleCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => selectTeam(category.id)}
                      className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                    >
                      {category.shortLabel} – {category.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" onClick={openGallery} className="hover:text-green-600">
              Galerie
            </button>

            <button
              type="button"
              onClick={() => navigate('/merch')}
              className="hover:text-green-600"
            >
              Merch
            </button>

            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setIsClubDropdownOpen((prev) => {
                    const next = !prev;
                    if (next) setIsTeamsDropdownOpen(false);
                    return next;
                  });
                }}
                className="hover:text-green-600"
              >
                Klub ▼
              </button>

              {isClubDropdownOpen && (
                <div className={theme === 'dark' ? 'absolute left-0 top-full mt-2 min-w-[230px] rounded-2xl border border-emerald-900/45 bg-[#0d1715] p-2 shadow-xl' : 'absolute left-0 top-full mt-2 min-w-[230px] rounded-2xl border border-gray-200 bg-white p-2 shadow-xl'}>
                  <button
                    type="button"
                    onClick={() => openClubPopup('filozofie')}
                    className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                  >
                    Filozofie
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('rodice')}
                    className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                  >
                    Pro rodiče
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('faq')}
                    className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                  >
                    FAQ
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('nabor')}
                    className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                  >
                    Nábor hráčů
                  </button>

                  <button
                    type="button"
                    onClick={openRegistration}
                    className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                  >
                    Registrace hráče
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('podnety')}
                    className={theme === 'dark' ? 'block w-full rounded-xl px-4 py-3 text-left text-slate-200 hover:bg-white/5' : 'block w-full rounded-xl px-4 py-3 text-left text-gray-800 hover:bg-gray-100'}
                  >
                    Kniha podnětů
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => openClubPopup('partneri')}
              className="hover:text-green-600"
            >
              Partneři
            </button>

            <button type="button" onClick={openTrainers} className="hover:text-green-600">
              Trenéři
            </button>

            <button
              type="button"
              onClick={() => openClubPopup('kde-nas-najdete')}
              className="hover:text-green-600"
            >
              Kde nás najdete
            </button>
            </nav>

            <button
              type="button"
              onClick={toggleTheme}
              className="theme-toggle-button"
              aria-label={theme === 'light' ? 'Přepnout na tmavý režim' : 'Přepnout na světlý režim'}
            >
              <span>{theme === 'light' ? '🌙' : '☀️'}</span>
              <span>{theme === 'light' ? 'Tmavý režim' : 'Světlý režim'}</span>
            </button>

            <label className="flex cursor-pointer items-center gap-1 text-sm font-medium text-gray-700 transition hover:text-green-600">
              <span>Sezona</span>
              <select
                value={selectedSeason}
                onChange={(e) => handleSeasonChange(e.target.value)}
                className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-gray-800 outline-none transition hover:text-green-600"
                aria-label="Vybrat sezonu"
              >
                {seasonOptions.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-300 md:hidden"
            aria-label="Otevřít menu"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-gray-700"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className={`ml-auto flex h-full w-[88%] max-w-sm flex-col overflow-y-auto rounded-l-[2rem] shadow-2xl ${
              theme === 'dark'
                ? 'border-l border-white/20 bg-gradient-to-b from-[#0f1a17] via-[#0c1513] to-[#08110f]'
                : 'border-l border-[#efe7da] bg-gradient-to-b from-[#fcfaf6] via-[#f7f2e9] to-[#f2eadf]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`border-b px-5 pb-5 pt-6 ${
                theme === 'dark'
                  ? 'border-white/10 bg-transparent'
                  : 'border-[#e7dccb] bg-transparent'
              }`}
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/logo.png"
                    alt="logo"
                    className={`h-11 w-11 rounded-full ${
                      theme === 'dark' ? 'ring-2 ring-white/10' : 'ring-2 ring-green-100'
                    }`}
                  />
                  <div>
                    <div className={theme === 'dark' ? 'text-lg font-black text-white' : 'text-lg font-black text-green-700'}>
                      ASK Lipůvka
                    </div>
                    <div className={theme === 'dark' ? 'text-sm text-slate-300' : 'text-sm text-gray-500'}>
                      Mládežnický fotbal
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border text-2xl shadow-sm transition ${
                    theme === 'dark'
                      ? 'border-white/10 bg-white/5 text-white hover:bg-white/10'
                      : 'border-[#e7dccb] bg-white/70 text-gray-600 hover:bg-white'
                  }`}
                  aria-label="Zavřít menu"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col px-3 pb-4 pt-3">
              <a
                href="#novinky"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Novinky
              </a>

              <a
                href="#zapasy"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Zápasy
              </a>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/kalendar');
                }}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Kalendář
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileTeamsDropdownOpen((prev) => {
                    const next = !prev;
                    if (next) setIsMobileClubDropdownOpen(false);
                    return next;
                  });
                }}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Týmy {isMobileTeamsDropdownOpen ? '▲' : '▼'}
              </button>

              {isMobileTeamsDropdownOpen && (
                <div className={`mx-2 mb-2 flex flex-col rounded-2xl p-2 ${theme === 'dark' ? 'border border-emerald-900/40 bg-white/5' : 'border border-[#e8dece] bg-white/80 shadow-sm'}`}>
                  {visibleCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => selectTeam(category.id)}
                      className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                    >
                      {category.shortLabel} – {category.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={openGallery}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Galerie
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/merch');
                }}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Merch
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileClubDropdownOpen((prev) => {
                    const next = !prev;
                    if (next) setIsMobileTeamsDropdownOpen(false);
                    return next;
                  });
                }}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Klub {isMobileClubDropdownOpen ? '▲' : '▼'}
              </button>

              {isMobileClubDropdownOpen && (
                <div className={`mx-2 mb-2 flex flex-col rounded-2xl p-2 ${theme === 'dark' ? 'border border-emerald-900/40 bg-white/5' : 'border border-[#e8dece] bg-white/80 shadow-sm'}`}>
                  <button
                    type="button"
                    onClick={() => openClubPopup('filozofie')}
                    className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                  >
                    Filozofie
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('rodice')}
                    className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                  >
                    Pro rodiče
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('faq')}
                    className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                  >
                    FAQ
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('nabor')}
                    className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                  >
                    Nábor hráčů
                  </button>

                  <button
                    type="button"
                    onClick={openRegistration}
                    className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                  >
                    Registrace hráče
                  </button>

                  <button
                    type="button"
                    onClick={() => openClubPopup('podnety')}
                    className={`rounded-xl px-4 py-3 text-left transition ${theme === 'dark' ? 'text-slate-200 hover:bg-white/5' : 'text-gray-700 hover:bg-[#f8f4ed]'}`}
                  >
                    Kniha podnětů
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => openClubPopup('kde-nas-najdete')}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Kde nás najdete
              </button>

              <button
                type="button"
                onClick={() => openClubPopup('partneri')}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Partneři
              </button>

              <button
                type="button"
                onClick={openTrainers}
                className={`mx-2 rounded-2xl px-4 py-4 text-left text-[1.05rem] font-semibold transition ${theme === 'dark' ? 'text-white hover:bg-white/5' : 'text-gray-800 hover:bg-white hover:shadow-sm'}`}
              >
                Trenéři
              </button>

              <div className="mt-auto px-2 pt-4">
                <div
                  className={`rounded-3xl p-4 shadow-sm ${
                    theme === 'dark'
                      ? 'border border-emerald-900/40 bg-gradient-to-br from-[#101816] to-[#0b1311]'
                      : 'border border-[#e8dece] bg-white/85'
                  }`}
                >
                  <div className={`mb-3 text-xs font-bold uppercase tracking-[0.18em] ${
                    theme === 'dark' ? 'text-emerald-200/65' : 'text-gray-500'
                  }`}>
                    Zobrazení webu
                  </div>

                  <label className={`mb-3 flex items-center justify-between rounded-2xl px-3 py-2 text-sm font-semibold ${
                    theme === 'dark' ? 'bg-white/5 text-slate-100' : 'bg-[#f8f4ed] text-gray-700'
                  }`}>
                    <span>Sezona</span>
                    <select
                      value={selectedSeason}
                      onChange={(e) => handleSeasonChange(e.target.value)}
                      className={`max-w-[9rem] bg-transparent text-right text-sm font-bold outline-none ${
                        theme === 'dark' ? 'text-white' : 'text-green-700'
                      }`}
                      aria-label="Vybrat sezonu"
                    >
                      {seasonOptions.map((season) => (
                        <option key={season} value={season}>
                          {season}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="theme-toggle-button w-full justify-center"
                    aria-label={theme === 'light' ? 'Přepnout na tmavý režim' : 'Přepnout na světlý režim'}
                  >
                    <span>{theme === 'light' ? '🌙' : '☀️'}</span>
                    <span>{theme === 'light' ? 'Tmavý režim' : 'Světlý režim'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <section
        id="top"
        className="relative flex min-h-[72vh] items-center justify-center px-4 text-center md:h-[80vh]"
      >
        <img src="/field.png" alt="hřiště" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/35" />

        <div className="relative z-10 max-w-xl text-center">
          <img src="/logo.png" alt="logo" className="mx-auto mb-4 w-16 md:w-20" />

          <h1 className="mb-2 text-3xl font-black text-white drop-shadow md:text-5xl">
            ASK Lipůvka
          </h1>

          <p className="mb-6 text-sm text-white/80 md:text-base">
            Oficiální klubový web mládeže ASK Lipůvka
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            {visibleCategories.map((category) => {
              const isActive = activeCategory === category.id;
              const categoryStyle = getCategoryStyle(category.id);

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => selectTeam(category.id)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    isActive
                      ? `${categoryStyle.button} shadow-lg`
                      : theme === 'dark'
                        ? 'bg-white/10 text-white ring-1 ring-white/15 hover:scale-105 hover:bg-white/15'
                        : 'bg-white text-gray-800 hover:scale-105'
                  }`}
                >
                  {category.label}
                  <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs">
                    {category.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <a
          href="#novinky"
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-white/90 transition hover:text-white"
          aria-label="Posunout dolů"
          style={{ animation: 'hintBounce 1.8s ease-in-out infinite' }}
        >
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">Scroll</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </a>
      </section>

      <section id="novinky" className="mx-auto max-w-5xl px-6 py-14">
        <div className={`rounded-3xl border p-8 shadow-sm ${categoryPanelThemeClass(activeCategoryStyle)}`}> 
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <div className={`text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
              {activeCategoryLabel}
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
              {activeCategoryShortLabel}
            </span>
          </div>

          <h2 className={`mb-4 text-3xl font-bold ${activeCategoryStyle.text}`}>Novinky</h2>

          {filteredNews.length > 0 ? (
            <div className="space-y-4">
              {filteredNews.map((item) => (
                <div
                  key={`${item.category}-${item.title}`}
                  className={`rounded-2xl p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${cardThemeClass}`}
                >
                  <div className={`mb-2 text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
                    {item.date}
                  </div>
                  <h3 className={`mb-2 text-xl font-bold ${mainTextClass}`}>{item.title}</h3>
                  <p className={mutedTextClass}>{item.text}</p>

                  {item.image && (
                    <button
                      type="button"
                      onClick={() => setSelectedNewsImage(item.image)}
                      className="group relative mt-4 block w-full overflow-hidden rounded-2xl border border-white/10 bg-black/10 p-2 text-left shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-2xl md:max-w-2xl"
                      aria-label={`Zvětšit fotku novinky ${item.title}`}
                    >
                      <div className="relative overflow-hidden rounded-xl bg-black/20">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="max-h-[420px] w-full object-contain transition duration-500 group-hover:scale-[1.03]"
                          loading="lazy"
                        />

                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/20 group-hover:opacity-100">
                          <div className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-gray-900 shadow-lg backdrop-blur">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                              />
                            </svg>
                            Zvětšit
                          </div>
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className={`rounded-2xl p-5 ${softCardThemeClass}`}>
              Pro tuto kategorii zatím nejsou doplněné žádné novinky.
            </div>
          )}
        </div>
      </section>

      <section id="zapasy" className="mx-auto max-w-5xl px-6 py-14">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className={`text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
            {activeCategoryLabel}
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
            {activeCategoryShortLabel}
          </span>
        </div>

        <div className="mb-6">
          <h2 className={`mb-2 text-3xl font-bold ${activeCategoryStyle.text}`}>Nadcházející zápasy/akce</h2>

          <button
            type="button"
            onClick={() => setIsScheduleOpen(true)}
            className={`mt-4 rounded-xl px-6 py-3 font-semibold transition hover:scale-[1.02] ${activeCategoryStyle.button}`}
          >
            Rozpis zápasů
          </button>
        </div>

        <div className="space-y-4">
          {upcomingScheduleItems.length > 0 ? (
            upcomingScheduleItems.map((item) =>
              item.type === 'event'
                ? renderCalendarEventCard(item.event)
                : renderMatchCard(item.match, Boolean(item.match.result1 || item.match.result2))
            )
          ) : (
            <div className={`rounded-2xl p-5 ${mutedBoxThemeClass}`}>
              V následujících 14 dnech nejsou pro tuto kategorii naplánované žádné zápasy ani akce.
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-14">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className={`text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
            {activeCategoryLabel}
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
            {activeCategoryShortLabel}
          </span>
        </div>

        <h2 className={`mb-6 text-3xl font-bold ${activeCategoryStyle.text}`}>Odehrané zápasy</h2>

        {latestPlayedMatch ? (
          <>
            {renderLatestPlayedHighlight(latestPlayedMatch)}

            {otherPlayedMatches.length > 0 && (
              <div className="space-y-4">
                {otherPlayedMatches.map((m) => renderMatchCard(m, true))}
              </div>
            )}
          </>
        ) : (
          <div className={`rounded-2xl p-5 ${mutedBoxThemeClass}`}>
            Pro tuto kategorii zatím nejsou žádné odehrané zápasy.
          </div>
        )}
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-14">
        <div className={`rounded-3xl border p-8 shadow-sm ${categoryPanelThemeClass(activeCategoryStyle)}`}>
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <div className={`text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
              {activeCategoryLabel}
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
              {activeCategoryShortLabel}
            </span>
          </div>

          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h2 className={`text-3xl font-bold ${activeCategoryStyle.text}`}>Kdy trénujeme</h2>

            <button
              type="button"
              onClick={openTeamCalendar}
              className={`rounded-xl px-5 py-3 text-sm font-bold transition hover:scale-[1.02] ${activeCategoryStyle.button}`}
            >
              Otevřít kalendář {activeCategoryShortLabel}
            </button>
          </div>

          <div className={`rounded-2xl p-6 text-lg shadow-sm ${cardThemeClass}`}>
            <div className={`mb-3 font-bold ${mainTextClass}`}>{activeCategoryLabel}</div>
            {activeCategoryTrainings.length > 0 ? (
              <div className="space-y-3">
                {activeCategoryTrainings.map((training) => (
                  <div key={training.id} className={`rounded-2xl p-4 ${softCardThemeClass}`}>
                    <div className={`font-bold ${mainTextClass}`}>
                      {getWeekdayLabel(training.weekday)} {training.timeFrom}–{training.timeTo}
                    </div>
                    {training.note && <div className={`mt-1 text-sm ${mutedTextClass}`}>{training.note}</div>}
                    {getTrainingValidityText(training) && (
                      <div className={`mt-2 text-xs font-semibold ${mutedTextClass}`}>{getTrainingValidityText(training)}</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className={mutedTextClass}>Tréninky budou doplněny.</div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-14">
        <div className={`rounded-3xl border p-8 shadow-sm ${categoryPanelThemeClass(activeCategoryStyle)}`}>
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <div className={`text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
              {activeCategoryLabel}
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
              {activeCategoryShortLabel}
            </span>
          </div>

          <h2 className={`mb-6 text-3xl font-bold ${activeCategoryStyle.text}`}>Fotky</h2>

          {teamGalleryAlbums.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                {visibleTeamGalleryAlbums.map((album) => {
                  const linkedMatch = getAlbumMatch(album.id);

                  return (
                    <button
                      type="button"
                      key={album.id}
                      onClick={() => openTeamAlbum(album)}
                      className={`overflow-hidden rounded-2xl text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${theme === 'dark' ? 'border border-emerald-900/45 bg-[#111f1c] text-slate-100' : 'border border-gray-200 bg-white text-gray-900'}`}
                    >
                      {renderAlbumCover(album)}
                      <div className="p-5">
                        <div className={`text-xl font-bold ${mainTextClass}`}>{album.title}</div>
                        {linkedMatch?.date && (
                          <div className={`mt-1 text-sm ${softMutedTextClass}`}>{linkedMatch.date}</div>
                        )}
                        <div className={`mt-1 text-sm ${softMutedTextClass}`}>
                          {album.photos?.length || 0} položek
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {hasMoreTeamAlbums && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllTeamAlbums((prev) => !prev)}
                    className={`rounded-xl px-6 py-3 font-semibold transition ${activeCategoryStyle.button}`}
                  >
                    {showAllTeamAlbums ? 'Zobrazit méně alb' : 'Zobrazit všechna alba'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className={`rounded-2xl p-5 ${softCardThemeClass}`}>
              Pro tuto kategorii zatím nejsou doplněná žádná alba.
            </div>
          )}
        </div>
      </section>

      {isGalleryOpen && !selectedAlbum && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={closeGallery}
        >
          <div className="flex min-h-full items-start justify-center">
            <div
              className="relative my-4 w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={closeGallery}
                className="absolute right-4 top-4 text-2xl text-gray-500 hover:text-black"
              >
                ×
              </button>

              <h2 className="mb-6 text-3xl font-bold text-green-600">Galerie ASK Lipůvka</h2>

              {globalGalleryAlbums.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {globalGalleryAlbums.map((album) => (
                    <button
                      type="button"
                      key={album.id}
                      onClick={() => {
                        setGallerySource('global');
                        setSelectedAlbum(album);
                        setSelectedPhotoIndex(null);
                      }}
                      className={`overflow-hidden rounded-2xl text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${theme === 'dark' ? 'border border-emerald-900/45 bg-[#111f1c] text-slate-100' : 'border border-gray-200 bg-white text-gray-900'}`}
                    >
                      {renderAlbumCover(album)}
                      <div className="p-5">
                        <div className={`text-xl font-bold ${mainTextClass}`}>{album.title}</div>
                        <div className={`mt-1 text-sm ${softMutedTextClass}`}>
                          {album.photos?.length || 0} položek
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className={`rounded-2xl p-5 ${mutedBoxThemeClass}`}>
                  Ve společné galerii zatím nejsou žádná alba.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isGalleryOpen && selectedAlbum && selectedPhotoIndex === null && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={backFromAlbum}
        >
          <div className="flex min-h-full items-start justify-center">
            <div
              className="relative my-4 w-full max-w-6xl rounded-2xl bg-white p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between gap-4 pr-10">
                <button
                  type="button"
                  onClick={backFromAlbum}
                  className="rounded-xl border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-100"
                >
                  ← Zpět na alba
                </button>

                <button
                  type="button"
                  onClick={backFromAlbum}
                  className="text-2xl text-gray-500 hover:text-black"
                >
                  ×
                </button>
              </div>

              <h2 className="mb-6 text-3xl font-bold text-green-600">{selectedAlbum.title}</h2>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {selectedAlbum.photos?.map((photo, index) =>
                  renderGalleryThumb(photo, index, selectedAlbum.title)
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setSelectedPhotoIndex(null)}
        >
          <div className="flex h-full w-full items-center justify-center">
            <div
              className="relative flex max-h-full max-w-6xl items-center justify-center"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <button
                type="button"
                onClick={() => setSelectedPhotoIndex(null)}
                className="absolute right-0 top-[-48px] z-20 text-3xl text-white"
              >
                ×
              </button>

              <button
                type="button"
                onClick={goToPrevPhoto}
                className="absolute left-[-10px] top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white/20 px-4 py-3 text-2xl text-white backdrop-blur md:block"
              >
                ‹
              </button>

              {isVideoFile(selectedPhoto) ? (
                <video
                  src={selectedPhoto}
                  controls
                  autoPlay
                  className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain"
                />
              ) : (
                <img
                  src={selectedPhoto}
                  alt="Zvětšená fotka"
                  className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain"
                />
              )}

              <button
                type="button"
                onClick={goToNextPhoto}
                className="absolute right-[-10px] top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white/20 px-4 py-3 text-2xl text-white backdrop-blur md:block"
              >
                ›
              </button>

              <div className="absolute bottom-[-42px] left-1/2 -translate-x-1/2 text-sm text-white/80">
                {selectedPhotoIndex + 1} / {selectedAlbum?.photos?.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedNewsImage && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center bg-black/90 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setSelectedNewsImage(null)}
        >
          <div
            className="relative flex max-h-full max-w-6xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedNewsImage(null)}
              className="absolute right-0 top-[-48px] z-20 text-3xl text-white"
              aria-label="Zavřít fotku"
            >
              ×
            </button>

            <img
              src={selectedNewsImage}
              alt="Zvětšená fotka novinky"
              className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}

      {selectedCalendarEventDetail && (
        <div
          className="fixed inset-0 z-[66] overflow-y-auto bg-black/70 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setSelectedCalendarEventDetail(null)}
        >
          <div className="flex min-h-full items-center justify-center">
            <div
              className={`relative my-4 w-full max-w-xl rounded-3xl border p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out] ${
                theme === 'dark'
                  ? 'border-emerald-900/60 bg-[#0d1715] text-slate-100'
                  : 'border-green-100 bg-white text-gray-900'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedCalendarEventDetail(null)}
                className={`absolute right-4 top-4 rounded-full px-3 py-1 text-2xl font-bold transition ${theme === 'dark' ? 'text-slate-300 hover:bg-white/10 hover:text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}
                aria-label="Zavřít událost"
              >
                ×
              </button>

              <div className="mb-3 inline-flex rounded-full bg-purple-500/15 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-purple-300">
                Událost
              </div>

              <h2 className={`pr-10 text-3xl font-black ${theme === 'dark' ? 'text-emerald-300' : 'text-green-700'}`}>
                {selectedCalendarEventDetail.title}
              </h2>

              <div className={`mt-5 space-y-3 rounded-2xl p-5 ${theme === 'dark' ? 'bg-white/5' : 'bg-green-50'}`}>
                <div className="flex gap-3">
                  <span className="w-7 shrink-0 text-xl">📅</span>
                  <div>
                    <div className="text-sm font-bold uppercase tracking-wide opacity-70">Datum</div>
                    <div className="font-bold">{selectedCalendarEventDetail.date?.toLocaleDateString?.('cs-CZ') || 'bez data'}</div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <span className="w-7 shrink-0 text-xl">🕒</span>
                  <div>
                    <div className="text-sm font-bold uppercase tracking-wide opacity-70">Čas</div>
                    <div className="font-bold">{selectedCalendarEventDetail.timeText}</div>
                  </div>
                </div>

                {selectedCalendarEventDetail.place && (
                  <div className="flex gap-3">
                    <span className="w-7 shrink-0 text-xl">📍</span>
                    <div>
                      <div className="text-sm font-bold uppercase tracking-wide opacity-70">Místo</div>
                      <div className="font-bold">{selectedCalendarEventDetail.place}</div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <span className="w-7 shrink-0 text-xl">👥</span>
                  <div>
                    <div className="text-sm font-bold uppercase tracking-wide opacity-70">Pro koho</div>
                    <div className="font-bold">{selectedCalendarEventDetail.teamLabel}</div>
                  </div>
                </div>
              </div>

              {selectedCalendarEventDetail.note && (
                <div className={`mt-5 rounded-2xl p-5 leading-7 ${theme === 'dark' ? 'bg-black/25 text-slate-200' : 'bg-gray-50 text-gray-700'}`}>
                  {selectedCalendarEventDetail.note}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {selectedCalendarEventDetail.googleUrl && (
                  <a
                    href={selectedCalendarEventDetail.googleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-2xl bg-green-600 px-5 py-3 font-bold text-white transition hover:bg-green-700"
                  >
                    📅 Přidat do Google kalendáře
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCalendarEventDetail(null)}
                  className={`rounded-2xl px-5 py-3 font-bold transition ${theme === 'dark' ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                >
                  Zavřít
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {clubPopupContent && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setClubPopupContent(null)}
        >
          <div className="flex min-h-full items-start justify-center">
            <div
              className={`relative my-4 w-full max-w-4xl rounded-2xl p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out] ${
                clubPopupContent === 'partneri' ||
                clubPopupContent === 'partner-nabidka' ||
                clubPopupContent === 'faq'
                  ? 'bg-[#f7f3eb]'
                  : 'bg-white'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setClubPopupContent(null)}
                className="absolute right-4 top-4 text-2xl text-gray-500 hover:text-black"
              >
                ×
              </button>

              {clubPopupContent === 'filozofie' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-600">Filozofie</h2>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
                      {activeCategoryShortLabel}
                    </span>
                  </div>

                  <div className={`mb-6 text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
                    {activeCategoryLabel}
                  </div>

                  <div className="rounded-2xl bg-gray-50 p-6">
                    <p className="leading-8 text-gray-700">
                      V ASK Lipůvka vedeme děti k radosti ze sportu, pohybu a hry v kolektivu.
                      Důraz klademe především na zábavu, všestranný rozvoj, fair play a pozitivní vztah ke sportu.
                    </p>

                    <p className="mt-4 leading-8 text-gray-700">
                      Výsledky nejsou v mládežnickém fotbale to nejdůležitější — mnohem více nám záleží na tom,
                      aby děti sport bavil, rozvíjely své dovednosti a cítily se v týmu dobře.
                    </p>

                    <p className="mt-4 leading-8 text-gray-700">
                      Chceme vytvářet prostředí, ve kterém se děti nebojí dělat chyby, učí se spolupracovat
                      a postupně si budují zdravé sebevědomí.
                    </p>
                  </div>
                </>
              )}

              {clubPopupContent === 'rodice' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-600">Pro rodiče</h2>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeCategoryStyle.softBadge}`}>
                      {activeCategoryShortLabel}
                    </span>
                  </div>

                  <div className={`mb-6 text-sm font-semibold uppercase tracking-wide ${activeCategoryStyle.text}`}>
                    {activeCategoryLabel}
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl bg-gray-50 p-6 md:col-span-2">
                      <p className="leading-8 text-gray-700">
                        Vážení rodiče, děkujeme vám za důvěru, kterou vkládáte do našeho klubu.
                        Společně chceme vytvořit prostředí, ve kterém se děti cítí dobře, mají radost ze sportu
                        a přirozeně se rozvíjejí.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-gray-50 p-6">
                      <h3 className="mb-3 text-xl font-bold text-green-600">Na čem si zakládáme</h3>
                      <ul className="space-y-2 text-gray-700">
                        <li>• radost ze hry a pohybu</li>
                        <li>• všestranný sportovní rozvoj</li>
                        <li>• respekt k trenérům, spoluhráčům i soupeřům</li>
                        <li>• fair play a pozitivní přístup</li>
                      </ul>
                    </div>

                    <div className="rounded-2xl bg-gray-50 p-6">
                      <h3 className="mb-3 text-xl font-bold text-green-600">Co od vás potřebujeme</h3>
                      <ul className="space-y-2 text-gray-700">
                        <li>• podporujte děti bez zbytečného tlaku na výkon</li>
                        <li>• respektujte trenéry a jejich rozhodnutí</li>
                        <li>• veďte děti k samostatnosti a zodpovědnosti</li>
                        <li>• pomáhejte vytvářet pozitivní atmosféru na hřišti</li>
                      </ul>
                    </div>

                    <div className="rounded-2xl bg-gray-50 p-6">
                      <h3 className="mb-3 text-xl font-bold text-green-600">Co nabízíme</h3>
                      <ul className="space-y-2 text-gray-700">
                        <li>• přátelské a bezpečné prostředí</li>
                        <li>• individuální přístup ke každému dítěti</li>
                        <li>• kvalifikované trenéry</li>
                        <li>• smysluplné využití volného času</li>
                      </ul>
                    </div>

                    <div className="rounded-2xl bg-gray-50 p-6">
                      <h3 className="mb-3 text-xl font-bold text-green-600">Důležité</h3>
                      <p className={`leading-7 ${mutedTextClass}`}>
                        Každé dítě se vyvíjí jiným tempem. Naším cílem není pouze vyhrávat,
                        ale především vychovat děti, které mají vztah ke sportu, pohybu a týmové spolupráci.
                      </p>
                    </div>
                  </div>
                </>
              )}

              {clubPopupContent === 'faq' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-700">Máte otázky?</h2>
                  </div>

                  <p className="mb-8 text-gray-700">
                    Tady najdete odpovědi na to, co rodiče nejčastěji zajímá.
                  </p>

                  <div className={`mb-8 overflow-hidden rounded-3xl p-1 shadow-sm ${
                    theme === 'dark' ? 'bg-[#0d1715] ring-1 ring-emerald-900/50' : 'bg-white/60'
                  }`}>
                    <div className={`flex h-[130px] items-center justify-center rounded-[22px] ${
                      theme === 'dark'
                        ? 'bg-gradient-to-br from-[#10211d] via-[#122a25] to-[#0c1715]'
                        : 'bg-gradient-to-br from-[#f2eadc] to-[#e8dcc6]'
                    }`}>
                      <div className="flex flex-wrap items-center justify-center gap-4 text-4xl md:text-5xl">
                        <span>❓</span>
                        <span>❔</span>
                        <span>❓</span>
                        <span>❔</span>
                        <span>❓</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {faqItems.map((item, index) => {
                      const isOpen = openFaqIndex === index;

                      return (
                        <div
                          key={item.question}
                          className={`overflow-hidden rounded-2xl border shadow-sm transition ${
                            theme === 'dark'
                              ? isOpen
                                ? 'border-emerald-700/50 bg-[#10201c] shadow-[0_16px_40px_rgba(0,0,0,0.26)]'
                                : 'border-emerald-950/60 bg-[#091310]'
                              : 'border-[#e6dccd] bg-white'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                            className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition ${
                              theme === 'dark'
                                ? isOpen
                                  ? 'bg-[#122722] text-white'
                                  : 'text-white hover:bg-[#0f1d1a]'
                                : isOpen
                                  ? 'bg-[#faf7f2] text-gray-900'
                                  : 'text-gray-900 hover:bg-[#faf7f2]'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <span className={`mt-0.5 text-lg ${theme === 'dark' ? 'drop-shadow-[0_0_10px_rgba(248,113,113,0.25)]' : ''}`}>❓</span>
                              <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{item.question}</span>
                            </div>
                            <span className={`text-xl ${theme === 'dark' ? 'text-emerald-300' : 'text-green-700'}`}>{isOpen ? '−' : '+'}</span>
                          </button>

                          {isOpen && (
                            <div className={`px-5 py-4 ${
                              theme === 'dark'
                                ? 'border-t border-emerald-800/40 bg-[#0b1714] text-slate-200'
                                : 'border-t border-[#efe6d8] text-gray-700'
                            }`}>
                              {item.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className={`mt-10 rounded-2xl p-6 text-center shadow-sm ${
                    theme === 'dark'
                      ? 'border border-emerald-900/40 bg-[#0d1715]'
                      : 'bg-white/70'
                  }`}>
                    <p className={mutedTextClass}>Nenašli jste odpověď?</p>

                    <p className="mt-2 text-sm text-gray-600">
                      Klidně nám napište nebo zavolejte.
                    </p>

                    <div className="mt-4 space-y-1 text-green-700">
                      <div className="font-semibold">Radek Mánek</div>
                      <div>
                        <a href="tel:606148368" className="hover:underline">606 148 368</a>
                      </div>
                      <div>
                        <a href="mailto:radek.manek@email.cz" className="hover:underline">
                          radek.manek@email.cz
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openClubPopup('podnety')}
                      className="mt-5 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:scale-105 hover:bg-green-700"
                    >
                      Napsat podnět / dotaz
                    </button>
                  </div>
                </>
              )}

              {clubPopupContent === 'nabor' && (
                <>
                  <div className="overflow-hidden rounded-3xl border border-green-100 bg-white shadow-sm">
                    <img
                      src="/nabor/nabor.png"
                      alt="Nábor hráčů ASK Lipůvka"
                      className="h-auto w-full object-cover"
                    />
                  </div>

                  <div className="mt-6 text-center">
                    <h2 className="text-3xl font-bold text-green-600">Nábor hráčů</h2>
                    <p className="mt-4 text-lg text-gray-700">
                      ASK Lipůvka hledá nové hráče do mládežnických kategorií.
                    </p>

                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <span className="rounded-full bg-green-100 px-4 py-2 font-semibold text-green-700">U7</span>
                      <span className="rounded-full bg-green-100 px-4 py-2 font-semibold text-green-700">U9</span>
                      <span className="rounded-full bg-green-100 px-4 py-2 font-semibold text-green-700">U11</span>
                    </div>

                    <p className="mt-5 text-gray-700">
                      Přijímáme děti od 5 let. Přijď si zatrénovat a staň se součástí ASK Lipůvka.
                    </p>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={openRecruitmentFromPopup}
                        className="rounded-xl bg-green-600 px-8 py-3 font-semibold text-white transition hover:scale-[1.02] hover:bg-green-700"
                      >
                        Přihlásit dítě
                      </button>
                    </div>
                  </div>
                </>
              )}

              {clubPopupContent === 'podnety' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-600">Kniha podnětů</h2>
                  </div>

                  <p className="mb-6 text-gray-600">
                    Máte podnět, připomínku nebo nápad, jak zlepšit fungování mládeže ASK Lipůvka?
                    Napište nám.
                  </p>

                  <form onSubmit={handleSubmitPodnet} className="space-y-4">
                    <input
                      type="text"
                      name="jmeno"
                      placeholder="Jméno"
                      required
                      className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
                    />

                    <input
                      type="text"
                      name="kontakt"
                      placeholder="Kontakt (e-mail nebo telefon – nepovinné)"
                      className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
                    />

                    <textarea
                      name="zprava"
                      placeholder="Napište nám váš podnět..."
                      required
                      rows="7"
                      className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
                    />

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-green-600 py-3 font-semibold text-white"
                    >
                      Odeslat
                    </button>
                  </form>
                </>
              )}

              {clubPopupContent === 'kde-nas-najdete' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-600">Kde nás najdete</h2>
                  </div>

                  <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                      <p className="mb-4 text-lg font-semibold text-gray-900">Adresa</p>
                      <p className="mb-6 text-gray-700">
                        Lipůvka 390
                        <br />
                        679 22 Lipůvka
                      </p>

                      <div className="mb-6 flex flex-wrap gap-4">
                        <a
                          href="https://mapy.cz/zakladni?source=addr&id=10845160&x=16.5539949&y=49.3398458&z=17"
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl bg-green-600 px-6 py-3 font-semibold text-white"
                        >
                          Otevřít v Mapy.cz
                        </a>

                        <a
                          href="https://www.google.com/maps/search/?api=1&query=Lipuvka+390+679+22+Lipuvka"
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-gray-400 px-6 py-3 font-semibold text-gray-700"
                        >
                          Navigovat (Google)
                        </a>
                      </div>

                      <div className="rounded-2xl bg-gray-50 p-5">
                        <h3 className="mb-2 text-lg font-bold text-gray-900">Praktické info</h3>
                        <ul className="space-y-2 text-gray-700">
                          <li>• Příjezd je možný přímo k areálu.</li>
                          <li>• Parkování je možné v okolí hřiště.</li>
                          <li>• V areálu probíhají nejen zápasy mládeže, ale i další klubové akce.</li>
                        </ul>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                      <iframe
                        title="Mapa areálu ASK Lipůvka"
                        src="https://www.google.com/maps?q=Lipuvka%20390%20679%2022%20Lipuvka&z=16&output=embed"
                        className="h-[320px] w-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  </div>
                </>
              )}

              {clubPopupContent === 'partneri' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-700">Partneři & sponzoři</h2>
                  </div>

                  <p className="mb-8 text-gray-700">
                    Děkujeme všem partnerům, kteří podporují mládež ASK Lipůvka.
                  </p>

                  <div className="space-y-6">
                    <a
                      href="https://revelop.cz/"
                      target="_blank"
                      rel="noreferrer"
                      className="flex justify-center transition hover:-translate-y-1 hover:scale-[1.02]"
                    >
                      <img
                        src="/partneri/revelop.png"
                        alt="Revelop"
                        className="h-24 w-auto rounded-2xl object-contain shadow-sm"
                      />
                    </a>

                    <a
                      href="https://www.blistr.cz"
                      target="_blank"
                      rel="noreferrer"
                      className="flex justify-center transition hover:-translate-y-1 hover:scale-[1.02]"
                    >
                      <img
                        src="/partneri/dh.jpg"
                        alt="BLISTR"
                        className="h-24 w-auto rounded-2xl object-contain shadow-sm"
                      />
                    </a>
                  </div>

                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() => openClubPopup('partner-nabidka')}
                      className="font-semibold text-green-700 underline underline-offset-4 hover:text-green-800"
                    >
                      Proč nás podpořit?
                    </button>
                  </div>
                </>
              )}

              {clubPopupContent === 'partner-nabidka' && (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-3 pr-10">
                    <h2 className="text-3xl font-bold text-green-700">Spolupráce s ASK Lipůvka</h2>
                  </div>

                  <p className="mb-8 text-gray-700">
                    Co vám můžeme nabídnout jako partnerovi:
                  </p>

                  <div className="mb-8 overflow-hidden rounded-3xl shadow-sm">
                    <img
                      src="/partneri/deti.jpg"
                      alt="Děti ASK Lipůvka na tréninku"
                      className="h-[220px] w-full object-cover"
                    />
                  </div>

                  <div className="mx-auto max-w-2xl space-y-8 text-left">
                    <div>
                      <div className="text-2xl font-bold text-green-700">⚽ Viditelnost</div>
                      <ul className="mt-3 space-y-2 text-lg text-gray-700">
                        <li>• logo na webu</li>
                        <li>• logo na sociálních sítích</li>
                        <li>• zmínky u příspěvků</li>
                      </ul>
                    </div>

                    <div>
                      <div className="text-2xl font-bold text-green-700">👥 Lokální dosah</div>
                      <ul className="mt-3 space-y-2 text-lg text-gray-700">
                        <li>• rodiče + děti + komunita</li>
                        <li>• lidé z Lipůvky a okolí</li>
                        <li>• reální zákazníci (ne fake dosah)</li>
                      </ul>
                    </div>

                    <div>
                      <div className="text-2xl font-bold text-green-700">❤️ Smysl</div>
                      <ul className="mt-3 space-y-2 text-lg text-gray-700">
                        <li>• podpora mládeže</li>
                        <li>• sport</li>
                        <li>• komunita</li>
                      </ul>
                    </div>
                  </div>

                  <div className="mt-10 text-center">
                    <p className={mutedTextClass}>
                      Chcete podpořit mládež ASK Lipůvka?
                    </p>

                    <button
                      type="button"
                      onClick={() => openClubPopup('podnety')}
                      className="mt-4 font-semibold text-green-700 underline underline-offset-4 hover:text-green-800"
                    >
                      Napište nám
                    </button>

                    <p className="mt-2 text-xs text-gray-500">
                      Kontakt můžete přidat dobrovolně (e-mail / telefon).
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {isTermsOpen && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-black/60 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setIsTermsOpen(false)}
        >
          <div className="flex min-h-full items-start justify-center">
            <div
              className="relative my-4 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsTermsOpen(false)}
                className="absolute right-4 top-4 text-2xl text-gray-500 hover:text-black"
              >
                ×
              </button>

              <h2 className="mb-6 text-3xl font-bold text-green-600">Registrační podmínky</h2>

              <div className="space-y-5 rounded-2xl bg-gray-50 p-6 text-gray-700">
                <div>
                  <h3 className="font-bold text-green-600">1. Zdravotní stav</h3>
                  <p className="mt-1 leading-7">
                    Prohlašuji, že dítě je zdravotně způsobilé k pravidelnému sportování a zavazuji se dodat lékařský posudek do 14 dnů.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">2. První pomoc</h3>
                  <p className="mt-1 leading-7">
                    Souhlasím, aby trenér v případě úrazu zajistil první pomoc a případné lékařské ošetření.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">3. Doprava na zápasy</h3>
                  <p className="mt-1 leading-7">
                    Souhlasím s přepravou dítěte na zápasy soukromými vozidly trenérů nebo rodičů.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">4. GDPR a média</h3>
                  <p className="mt-1 leading-7">
                    Souhlasím se zpracováním osobních údajů a zveřejněním fotografií pro potřeby klubu.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">5. Povinnosti</h3>
                  <p className="mt-1 leading-7">
                    Dítě je povinno dodržovat pokyny trenérů a pravidla klubu.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">6. Turnaje a akce</h3>
                  <p className="mt-1 leading-7">
                    Souhlasím s účastí dítěte na trénincích, zápasech a akcích klubu.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">7. Odchody</h3>
                  <p className="mt-1 leading-7">
                    Jsem zodpovědný za odchod dítěte po skončení akce.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-green-600">8. Odpovědnost trenérů</h3>
                  <p className="mt-1 leading-7">
                    Trenéři zodpovídají za děti pouze v čase tréninků a zápasů.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setTermsAccepted(true);
                    setIsTermsOpen(false);
                  }}
                  className="rounded-xl bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700"
                >
                  Rozumím a souhlasím
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isScheduleOpen && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-black/60 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setIsScheduleOpen(false)}
        >
          <div className="flex min-h-full items-start justify-center">
            <div
              className="relative my-4 w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl animate-[scaleIn_0.2s_ease-out]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsScheduleOpen(false)}
                className="absolute right-4 top-4 z-10 text-3xl text-white"
              >
                ×
              </button>

              <div className="relative h-56 w-full">
                <img
                  src={activeCategoryImage}
                  alt={activeCategoryLabel}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/45" />
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
                  <div className={`mb-2 rounded-full px-4 py-1 text-sm font-semibold backdrop-blur ${activeCategoryStyle.badge}`}>
                    {activeCategoryLabel}
                  </div>
                  <h2 className="text-3xl font-black md:text-4xl">Rozpis zápasů</h2>
                  <p className="mt-2 text-lg text-white/90">Sezona {CURRENT_SEASON}</p>
                </div>
              </div>

              <div className="p-6">
                <div className="mb-5 flex flex-wrap items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${activeCategoryStyle.softBadge}`}>
                    {activeCategoryShortLabel}
                  </span>
                  <span className={`text-sm ${softMutedTextClass}`}>Kompletní přehled zápasů vybrané kategorie v sezoně {CURRENT_SEASON}</span>
                </div>

                <div className="mb-5 flex flex-wrap gap-2">
                  {scheduleSeasonPartOptions.map((option) => {
                    const active = scheduleSeasonPart === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setScheduleSeasonPart(option.id)}
                        className={`rounded-full px-4 py-2 text-sm font-black transition ${
                          active
                            ? activeCategoryStyle.button
                            : theme === 'dark'
                              ? 'bg-white/10 text-slate-200 hover:bg-white/15'
                              : `${activeCategoryStyle.softBadge} opacity-80 hover:opacity-100`
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-4">
                  {fullScheduleMatches.length > 0 ? (
                    fullScheduleMatches.map((m) => {
                      const isToday = isSameDay(parseMatchDate(m.date), todayStart);
                      const categoryStyle = getCategoryStyle(m.category);
                      const matchType = getMatchType(m.matchType);
                      const label1 = m.matchLabel1?.trim() || '1. blok';
                      const label2 = m.matchLabel2?.trim() || '2. blok';

                      return (
                        <div
                          key={m.id || `schedule-${m.date}-${m.opponent}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setIsScheduleOpen(false);
                            if (m.id) navigate(`/zapas/${m.id}`);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setIsScheduleOpen(false);
                              if (m.id) navigate(`/zapas/${m.id}`);
                            }
                          }}
                          className={`group w-full cursor-pointer rounded-2xl border p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                            isToday
                              ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                              : categoryPanelThemeClass(categoryStyle)
                          }`}
                        >
                          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <OpponentLogos match={m} />
                                <div className="flex flex-wrap items-center gap-2 text-lg font-bold text-gray-900">
                                  <span>
                                    {m.home
                                      ? `ASK Lipůvka vs. ${m.opponent}`
                                      : `${m.opponent} vs. ASK Lipůvka`}
                                  </span>
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${categoryStyle.badge}`}>
                                    {getCategoryShortLabel(m.category)}
                                  </span>
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${getMatchTypeBadgeClass(matchType)}`} title={matchType.label}>
                                    {matchType.icon} {matchType.shortLabel}
                                  </span>
                                </div>

                                {isToday && (
                                  <span className="animate-pulse rounded-full bg-green-600 px-4 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-md">
                                    DNES
                                  </span>
                                )}
                              </div>

                              <div className={`mt-1 text-sm ${softMutedTextClass}`}>{m.date} • {m.time}</div>

                              <div className="mt-2 text-sm font-medium text-gray-700">
                                Hraje se: {m.venue || (m.home ? 'Lipůvka' : 'bude doplněno')}
                              </div>

                              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm transition duration-200 group-hover:scale-[1.03] group-hover:shadow-md">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-4 w-4 transition duration-200 group-hover:scale-110 group-hover:rotate-3"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                                  />
                                </svg>
                                Detail zápasu
                              </div>


                              <a
                                href={buildGoogleCalendarUrl(m)}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm transition duration-200 hover:scale-[1.03] hover:shadow-md"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-4 w-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M8 7V3m8 4V3M5 11h14M7 21h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v12a2 2 0 002 2z"
                                  />
                                </svg>
                                Přidat do Google kalendáře
                              </a>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                              <span
                                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                                  m.home ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                                }`}
                              >
                                {m.home ? 'Domácí' : 'Venkovní'}
                              </span>

                              {m.result1 || m.result2 ? (
                                <div className="flex flex-col gap-2 text-right">
                                  {m.result1 && (
                                    <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
                                      {label1}: {m.result1}
                                    </span>
                                  )}
                                  {m.result2 && (
                                    <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
                                      {label2}: {m.result2}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
                                  Zápas před námi
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className={`rounded-2xl p-5 ${mutedBoxThemeClass}`}>
                      Pro tuto kategorii zatím není rozpis zápasů/akcí doplněný.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isRegistrationOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 animate-[fadeIn_0.2s_ease-out]"
          onClick={closeRegistration}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeRegistration}
              className="absolute right-4 top-4 text-2xl text-gray-500 hover:text-black"
            >
              ×
            </button>

            <h2 className="text-3xl font-bold text-green-600">Registrace hráče</h2>
            <p className="mt-3 text-gray-600">Vyplňte formulář a my se vám ozveme.</p>

            <form onSubmit={handleSubmit} className="mx-auto mt-8 space-y-4 text-left">
              <input
                type="text"
                name="jmeno"
                placeholder="Jméno"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="text"
                name="prijmeni"
                placeholder="Příjmení"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="text"
                name="adresa"
                placeholder="Adresa (ulice a číslo popisné)"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="text"
                name="datum_narozeni"
                placeholder="Datum narození (např. 12.3.2018)"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="text"
                name="mesto_narozeni"
                placeholder="Město narození"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="text"
                name="rodne_cislo"
                placeholder="Rodné číslo"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="text"
                name="rodic"
                placeholder="Jméno a příjmení rodiče / zákonného zástupce"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />
              <input
                type="tel"
                name="telefon"
                placeholder="Telefon zákonného zástupce"
                required
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-black placeholder:text-gray-500"
              />

              <div className="rounded-2xl bg-gray-50 p-4">
                <div className="flex items-start gap-3">
                  <input
                    id="souhlas-podminky"
                    type="checkbox"
                    name="souhlas"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    required
                    className="mt-1 h-4 w-4 rounded border-gray-300"
                  />

                  <label htmlFor="souhlas-podminky" className="text-sm leading-6 text-gray-700">
                    Potvrzuji, že jsem se seznámil/a s registračními podmínkami, souhlasy a GDPR.
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setIsTermsOpen(true)}
                  className="mt-3 font-semibold text-green-600 underline underline-offset-2 hover:text-green-700"
                >
                  Zobrazit registrační podmínky
                </button>
              </div>

              <button
                type="submit"
                disabled={!termsAccepted}
                className={`w-full rounded-xl py-3 font-semibold text-white transition ${
                  termsAccepted
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'cursor-not-allowed bg-gray-300'
                }`}
              >
                Odeslat registraci
              </button>
            </form>
          </div>
        </div>
      )}

      {isTrainersOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-4 py-6 animate-[fadeIn_0.2s_ease-out]"
          onClick={() => setIsTrainersOpen(false)}
        >
          <div className="flex min-h-full items-start justify-center">
            <div
              className="relative my-4 w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsTrainersOpen(false)}
                className="absolute right-4 top-4 text-2xl text-gray-500 hover:text-black"
              >
                ×
              </button>

              <h2 className="mb-6 text-3xl font-bold text-green-600">Realizační tým mládeže</h2>

              <h3 className="mb-4 text-xl font-bold">Vedení mládeže</h3>

              <div className="mb-8 grid gap-6 md:grid-cols-2">
                {publicTeam.management.map((person) => (
                  <div
                    key={person.name}
                    className={`rounded-2xl p-5 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${theme === 'dark' ? 'border border-emerald-900/45 bg-white/5 text-slate-100' : 'bg-gray-100 text-gray-900'}`}
                  >
                    <img
                      src={person.photo}
                      alt={person.name}
                      className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
                    />

                    <div className="text-lg font-bold">{person.name}</div>
                    <div className={`text-sm ${softMutedTextClass}`}>{person.role}</div>
                    {person.subrole && (
                      <div className={`text-sm ${softMutedTextClass}`}>{person.subrole}</div>
                    )}

                    {person.licence && (
                      <div className="mt-2 inline-block rounded-full bg-green-600 px-3 py-1 text-xs font-bold text-white">
                        {person.licence}
                      </div>
                    )}

                    {person.phone && (
                      <a
                        href={`tel:${person.phone}`}
                        className="mt-3 block font-semibold text-green-600 hover:underline"
                      >
                        {person.phoneLabel}
                      </a>
                    )}

                    {person.email && (
                      <a
                        href={`mailto:${person.email}`}
                        className="block text-green-600 hover:underline"
                      >
                        {person.email}
                      </a>
                    )}
                  </div>
                ))}
              </div>

              <h3 className="mb-4 text-xl font-bold">Trenéři</h3>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {publicTeam.trainers.map((person) => {
                  const categoryStyle = getCategoryStyle(person.category);

                  return (
                    <div
                      key={person.name}
                      className={`rounded-2xl p-5 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${theme === 'dark' ? 'border border-emerald-900/45 bg-white/5 text-slate-100' : 'bg-gray-100 text-gray-900'}`}
                    >
                      <img
                        src={person.photo}
                        alt={person.name}
                        className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
                      />

                      <div className="text-lg font-bold">{person.name}</div>

                      <div className="mt-1 flex items-center justify-center gap-2">
                        <div className={`text-sm ${softMutedTextClass}`}>{person.role}</div>

                        {person.category && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold ${categoryStyle.badge}`}
                          >
                            {getCategoryShortLabel(person.category)}
                          </span>
                        )}
                      </div>

                      {person.licence && (
                        <div className="mt-2 inline-block rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                          {person.licence}
                        </div>
                      )}

                      {person.phone && (
                        <a
                          href={`tel:${person.phone}`}
                          className="mt-2 block font-semibold text-green-600 hover:underline"
                        >
                          {person.phoneLabel}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <section className="mx-auto max-w-5xl px-6 pb-6">
        <div className={`text-center text-sm ${softMutedTextClass}`}>
          Návštěvnost webu:{' '}
          <span className={`font-semibold ${mutedTextClass}`}>
            {visitCount !== null ? visitCount.toLocaleString('cs-CZ') : '...'}
          </span>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-10">
        <div className={`rounded-2xl p-6 text-center shadow-sm ${theme === 'dark' ? 'border border-emerald-900/45 bg-[#0d1715] text-slate-100' : 'bg-gray-50 text-gray-900'}`}>
          <h3 className={`mb-3 text-xl font-bold ${mainTextClass}`}>Mládežnické týmy ASK Lipůvka</h3>

          <p className={mutedTextClass}>
            Mládežnický fotbal ASK Lipůvka zahrnuje nesoutěžní týmy – fotbalovou školičku (U7) a předpřípravku (U8) – a tři soutěžní týmy: mladší přípravku (U9), starší přípravku (U11) a mladší žáky (U13).
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {[
              { category: 'predpripravka', shortLabel: 'U7', label: 'Fotbalová školička', icon: '🌱', group: 'Nesoutěžní' },
              { category: 'predpripravka', shortLabel: 'U8', label: 'Předpřípravka', icon: '⚽', group: 'Nesoutěžní' },
              { category: 'mladsi-pripravka', shortLabel: 'U9', label: 'Mladší přípravka', icon: '🟢', group: 'Soutěžní' },
              { category: 'starsi-pripravka', shortLabel: 'U11', label: 'Starší přípravka', icon: '🟠', group: 'Soutěžní' },
              { category: 'mladsi-zaci', shortLabel: 'U13', label: 'Mladší žáci', icon: '🟣', group: 'Soutěžní' },
            ].map((teamLink) => {
              const categoryStyle = getCategoryStyle(teamLink.category);
              const isActiveTeam = activeCategory === teamLink.category;

              return (
                <button
                  key={`${teamLink.shortLabel}-${teamLink.label}`}
                  type="button"
                  onClick={() => selectTeam(teamLink.category)}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-black shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                    isActiveTeam ? categoryStyle.button : categoryStyle.softBadge
                  }`}
                  title={`Přepnout na ${teamLink.label}`}
                >
                  <span>{teamLink.icon}</span>
                  <span>{teamLink.shortLabel}</span>
                  <span className="hidden sm:inline">{teamLink.label}</span>
                </button>
              );
            })}
          </div>

          <div className={`mt-3 text-xs font-semibold ${softMutedTextClass}`}>
            Nesoutěžní týmy U7 a U8 • Soutěžní týmy U9, U11 a U13
          </div>
        </div>
      </section>

      <footer className="py-8 text-center text-gray-500">
        <div className="mb-6 flex flex-wrap items-center justify-center gap-5">
          <a
            href="https://www.facebook.com/people/ASK-Lip%C5%AFvka/100093969443650/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-14 items-center gap-2 rounded-xl bg-blue-600 px-5 text-base font-bold text-white transition hover:-translate-y-1 hover:scale-105 hover:bg-blue-700 hover:shadow-lg"
            aria-label="Facebook ASK Lipůvka"
            title="Facebook ASK Lipůvka"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.88 3.77-3.88 1.09 0 2.23.19 2.23.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
            </svg>
            Facebook
          </a>

          <a
            href="https://revelop.cz/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-14 items-center justify-center overflow-hidden rounded-2xl transition hover:-translate-y-1 hover:scale-105 hover:shadow-lg"
            aria-label="Revelop"
            title="Revelop"
          >
            <img
              src="/partneri/revelop.png"
              alt="Revelop"
              className="h-14 w-auto object-contain"
            />
          </a>

          <a
            href="https://www.blistr.cz"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-14 items-center justify-center overflow-hidden rounded-2xl transition hover:-translate-y-1 hover:scale-105 hover:shadow-lg"
            aria-label="BLISTR"
            title="BLISTR"
          >
            <img
              src="/partneri/dh.jpg"
              alt="BLISTR"
              className="h-14 w-auto object-contain"
            />
          </a>

          <a
            href="https://asklipuvka.cz"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-14 items-center rounded-xl border border-green-600 px-5 text-base font-bold text-green-700 transition hover:-translate-y-1 hover:scale-105 hover:bg-green-50 hover:shadow-lg"
          >
            "A" tým muži
          </a>
        </div>

        <div>© 2026 ASK Lipůvka</div>
      </footer>
    </div>
  );
}

import { getDocFromServer } from 'firebase/firestore';

const pokerInitialNames = ["Radek Mánek", "Milan Jacko", "Honza od Báry", "Petr Drobeček", "Ivoš Rychlý", "Kamila Mánková", "Milan Taraba", "Jaroslav Urbánek", "Víťa Kotásek", "Honza Zorník", "Michal Valko", "Tomáš Vrbovský", "Honza Pospíšil", "Michal Kubát"];
function pokerRandomBelow(max) {
  const limit = 4294967296 - (4294967296 % max);
  const value = new Uint32Array(1);
  do { crypto.getRandomValues(value); } while(value[0] >= limit);
  return value[0] % max;
}
function pokerDrawPlayers(roster) {
  const shuffled = roster.map(p=>({id:p.id,name:p.name}));
  for(let i=shuffled.length-1;i>0;i--){const j=pokerRandomBelow(i+1);[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
  const count=Math.ceil(shuffled.length/8), seats=[];
  for(let t=0;t<count;t++){
    const size=Math.floor(shuffled.length/count)+(t<shuffled.length%count?1:0);
    for(let seat=1;seat<=size;seat++)seats.push({table:String.fromCharCode(65+t),seat});
  }
  return shuffled.map((p,i)=>({...p,...seats[i]}));
}
function PokerSeating({draw}) {
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),150);return()=>clearInterval(timer);},[draw?.id]);
  if(!draw?.seats?.length)return <p className="poker-sub">Stoly se zobrazí po losování.</p>;
  const shown=Math.max(0,Math.floor((now-draw.startedAt)/450));
  const tables=[...new Set(draw.seats.map(p=>p.table))];
  const positions=[[30,10],[70,10],[87,36],[87,64],[70,90],[30,90],[13,64],[13,36]];
  return <><p className="poker-sub" role="status">{shown<draw.seats.length?`Losování… ${Math.min(shown,draw.seats.length)} / ${draw.seats.length}`:'Rozlosování dokončeno · najdi své jméno a místo'}</p><div className="poker-tables">{tables.map(table=><section className="poker-table-wrap" key={table} aria-label={`Stůl ${table}`}><div className="poker-felt"><strong>STŮL {table}</strong><span>♠ ♥ ♣ ♦</span></div>{positions.map(([left,top],i)=>{const index=draw.seats.findIndex(p=>p.table===table&&p.seat===i+1);const player=draw.seats[index];const visible=index>=0&&index<shown;return <div className={`poker-seat ${visible?'poker-seat-filled':''}`} style={{left:`${left}%`,top:`${top}%`}} key={i}><b>{table}{i+1}</b><span>{visible?player.name:player?'…':'Volné'}</span></div>;})}</section>)}</div></>;
}
const POKER_KEY = 'ask-poker-christmas-v1';
const pokerDefault = () => ({roster:pokerInitialNames.map((name,i)=>({id:'initial-'+i,name,paid:false})), showPlayers:false, showSeating:false, seatingDraw:null, structureVersion:4, anteMode:'bb', startStack:30000, rebuyStack:30000, addonStack:30000, players:8, remaining:8, feeEnabled:false, fee:0, entry:500, rebuys:0, rebuyLimit:1, rebuyPriceOverride:null, rebuyPrice:500, addons:0, addonPrice:500, extra:0, payouts:'50, 30, 20', index:0, seconds:1800, running:false, deadline:null, levels:[
  ...[[100,200],[200,400],[300,600]].map(([small,big])=>({small,big,ante:big,minutes:30,break:false})),
  {break:true,minutes:15},
  ...[[400,800],[500,1000],[600,1200]].map(([small,big])=>({small,big,ante:big,minutes:30,break:false})),
  {break:true,minutes:10},
  ...[[800,1600],[1000,2000],[1500,3000],[2000,4000],[3000,6000],[4000,8000],[5000,10000],[6000,12000],[8000,16000],[10000,20000]].map(([small,big])=>({small,big,ante:big,minutes:30,break:false}))
]});
function pokerMigrate(s) {
  if(s.structureVersion===4) return s;
  if(s.structureVersion===3 || s.structureVersion===2) return {...s,structureVersion:4,anteMode:'bb'};
  const defaults=pokerDefault();
  return {...s,structureVersion:4,anteMode:'bb',startStack:30000,levels:defaults.levels,index:0,seconds:1800,running:false,deadline:null};
}
function pokerRebuy(s) {
  const count=Math.max(0,Math.floor(Number(s.rebuys)||0));
  const perPlayer=Math.max(0,Math.floor(Number(s.rebuyLimit)||0));
  const max=Math.max(0,Math.floor(Number(s.players)||0))*perPlayer;
  const price=s.rebuyPriceOverride==null?Math.max(0,Number(s.entry)||0):Math.max(0,Number(s.rebuyPriceOverride)||0);
  return {count,perPlayer,max,price,available:Math.max(0,max-count)};
}
function pokerChangeRebuy(s,delta) {
  const {count,max}=pokerRebuy(s);
  // Transactions recheck the cap against the current shared state.
  // Lowering a cap never removes previously recorded purchases.
  if(delta===1&&count<max)return {...s,rebuys:count+1};
  if(delta===-1&&count>0)return {...s,rebuys:count-1};
  return s;
}
function pokerPrizepool(s) {
  const feePerEntry=s.feeEnabled?Math.min(s.entry,Math.max(0,Number(s.fee)||0)):0;
  const {count,price}=pokerRebuy(s);
  return {feePerEntry,totalFee:s.players*feePerEntry,pool:s.players*(s.entry-feePerEntry)+s.extra+count*price};
}
function pokerTick(s, now=Date.now()) {
  if(!s.running || !s.deadline) return s;
  let index=s.index, deadline=s.deadline;
  while(now>=deadline && index<s.levels.length-1){index++;deadline+=s.levels[index].minutes*60000;}
  if(now>=deadline) return {...s,index,seconds:0,running:false,deadline:null};
  const seconds=Math.ceil((deadline-now)/1000);
  return index===s.index&&deadline===s.deadline&&seconds===s.seconds?s:{...s,index,deadline,seconds};
}
const pokerWallClockFormat=new Intl.DateTimeFormat('cs-CZ',{timeZone:'Europe/Prague',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function PokerWallClock(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const tick=()=>setNow(new Date());
    const timer=setInterval(tick,1000);
    document.addEventListener('visibilitychange',tick);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick);};
  },[]);
  return <div className="poker-wall-clock"><span>Aktuální čas</span><time dateTime={now.toISOString()}>{pokerWallClockFormat.format(now)}</time></div>;
}
const pokerChips=[
  {name:'Černá',color:'#151515',value:100},
  {name:'Modrá',color:'#245bb7',value:500},
  {name:'Zelená',color:'#21834a',value:1000},
  {name:'Tmavě červená',color:'#881f35',value:5000},
  {name:'Bílá',color:'#f8f8f8',value:10000}
];
function pokerChipMix(amount){
  let remainder=Math.max(0,Number(amount)||0);
  const chips=[];
  for(const chip of [...pokerChips].reverse()){
    const count=Math.floor(remainder/chip.value);
    if(count){chips.push({...chip,count});remainder-=count*chip.value;}
  }
  return {chips,remainder};
}
function PokerBlindAmount({label,amount}){
  const {chips,remainder}=pokerChipMix(amount);
  return <div className="poker-blind-part">
    <span className="poker-blind-label">{label}</span>
    <strong className="poker-blind-number">{Number(amount).toLocaleString('cs-CZ')}</strong>
    <div className="poker-blind-chips" aria-label="Příklad složení žetonů">
      {chips.map(chip=><span className="poker-blind-chip-group" key={chip.value} title={chip.count+' × '+chip.name+' ('+chip.value.toLocaleString('cs-CZ')+')'} aria-label={chip.count+' × '+chip.name+' '+chip.value}><span className="poker-chip-token" style={{backgroundColor:chip.color}} aria-hidden="true"/><b>{chip.count}×</b></span>)}
      {remainder>0&&<small>+ {remainder.toLocaleString('cs-CZ')}</small>}
      {!chips.length&&!remainder&&<span className="poker-sub">—</span>}
    </div>
  </div>;
}
function PokerBlinds({level,anteMode}){
  if(level.break)return <div className="poker-blinds">PŘESTÁVKA</div>;
  const bbAnte=anteMode==='bb',ante=bbAnte?level.big:level.ante;
  return <div className="poker-blind-display">
    <div className="poker-blind-line">
      <PokerBlindAmount label="SMALL BLIND" amount={level.small}/>
      <span className="poker-blind-separator" aria-hidden="true">/</span>
      <PokerBlindAmount label="BIG BLIND" amount={level.big}/>
      {ante>0&&<><span className="poker-blind-separator" aria-hidden="true">{bbAnte?'+':'·'}</span><PokerBlindAmount label={bbAnte?'BB ANTE':'ANTE'} amount={ante}/></>}
    </div>
    {bbAnte&&ante>0&&<div className="poker-blind-total">Hráč na BB celkem: <strong>{(Number(level.big)+Number(ante)).toLocaleString('cs-CZ')}</strong></div>}
  </div>;
}
function pokerSoundAnnouncement(level,anteMode,wasBreak){
  if(level.break)return 'Přestávka. '+level.minutes+' minut.';
  const ante=anteMode==='bb'?level.big:level.ante;
  return (wasBreak?'Pokračujeme ve hře. ':'Zvyšujeme blindy. ')+'Malý blind '+level.small+'. Velký blind '+level.big+'. '+(ante>0?(anteMode==='bb'?'Ante velkého blindu ':'Ante ')+ante+'.':'');
}
function pokerSoundCue(previous,current){
  if(!previous||!current.ready)return null;
  if(current.index>previous.index)return 'level';
  if(current.index!==previous.index)return null;
  if(previous.running&&!current.running&&current.seconds===0&&previous.seconds>0)return 'end';
  if(current.running&&current.seconds>=1&&current.seconds<=5&&current.seconds!==previous.seconds)return 'beep';
  return null;
}
function usePokerAudio(state,ready,setNotice){
  const [enabled,setEnabled]=useState(false);
  const context=useRef(null), previous=useRef(null), lastBeep=useRef(null), voiceTimer=useRef(null);
  const speak=message=>{
    try{
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
      const utterance=new SpeechSynthesisUtterance(message);
      utterance.lang='cs-CZ';utterance.rate=0.95;utterance.volume=1;
      const voice=window.speechSynthesis.getVoices().find(v=>/^cs(?:[-_]|$)/i.test(v.lang));
      if(voice)utterance.voice=voice;
      window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
    }catch{}
  };
  const play=tones=>{
    try{
      const ctx=context.current;
      if(!ctx||ctx.state!=='running')return;
      let start=ctx.currentTime+0.015;
      for(const [frequency,duration,gap] of tones){
        const oscillator=ctx.createOscillator(),gain=ctx.createGain();
        oscillator.type='sine';oscillator.frequency.value=frequency;
        gain.gain.setValueAtTime(0.001,start);
        gain.gain.exponentialRampToValueAtTime(0.22,start+0.015);
        gain.gain.exponentialRampToValueAtTime(0.001,start+duration);
        oscillator.connect(gain);gain.connect(ctx.destination);
        oscillator.start(start);oscillator.stop(start+duration+0.015);
        oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
        start+=duration+gap;
      }
    }catch{}
  };
  const toggle=()=>{
    if(enabled){
      setEnabled(false);clearTimeout(voiceTimer.current);
      try{window.speechSynthesis?.cancel();context.current?.suspend().catch(()=>{});}catch{}
      return;
    }
    const Audio=window.AudioContext||window.webkitAudioContext;
    const canSpeak=Boolean(window.speechSynthesis&&window.SpeechSynthesisUtterance);
    if(!Audio&&!canSpeak){setNotice('Tento prohlížeč nepodporuje zvukové upozornění.');return;}
    setEnabled(true);setNotice('');
    if(Audio){
      try{
        if(!context.current||context.current.state==='closed')context.current=new Audio();
        context.current.resume().then(()=>play([[880,0.12,0]])).catch(()=>setNotice('Zvukové pípání se nepodařilo spustit. Zkus zvuk zapnout znovu.'));
      }catch{setNotice('Zvukové pípání se nepodařilo spustit.');}
    }else setNotice('Prohlížeč nepodporuje pípání. K dispozici je pouze hlas, pokud je podporován.');
    if(canSpeak)speak('Zvuk zapnut.');
  };
  useEffect(()=>{
    const level=state.levels[state.index];
    const current={ready,index:state.index,seconds:state.seconds,running:state.running,break:Boolean(level?.break)};
    const before=previous.current;previous.current=current;
    if(!enabled||!ready||!before?.ready)return;
    if(current.index!==before.index||current.seconds>5)lastBeep.current=null;
    const cue=pokerSoundCue(before,current);
    if(cue==='beep'){
      const key=current.index+':'+current.seconds;
      if(lastBeep.current!==key){lastBeep.current=key;play([[current.seconds===1?1100:880,0.14,0]]);}
    }else if(cue==='level'||cue==='end'){
      clearTimeout(voiceTimer.current);
      play([[660,0.12,0.04],[990,0.22,0]]);
      const message=cue==='end'?'Level skončil.':pokerSoundAnnouncement(level,state.anteMode,before.break);
      voiceTimer.current=setTimeout(()=>speak(message),400);
    }
  },[enabled,ready,state.index,state.seconds,state.running,state.anteMode,state.levels]);
  useEffect(()=>()=>{clearTimeout(voiceTimer.current);try{window.speechSynthesis?.cancel();context.current?.close().catch(()=>{});}catch{}},[]);
  return {enabled,toggle};
}
function PokerTournament(){
  const [state,setLocalState]=useState(()=>{try{const s=JSON.parse(localStorage.getItem(POKER_KEY)); if(s && Array.isArray(s.levels)&&s.levels.length&&s.index>=0&&s.index<s.levels.length&&s.levels.every(l=>l.minutes>=1)) return pokerTick({...pokerDefault(),...pokerMigrate(s)});}catch{} return pokerDefault();});
  const [tv,setTv]=useState(false), [settings,setSettings]=useState(true), [time,setTime]=useState('30:00'), [notice,setNotice]=useState('');
  const [newPlayer,setNewPlayer]=useState('');
  const root=useRef(null);
  const infoDialog=useRef(null);
  const playersDialog=useRef(null);
  useEffect(()=>{const onFullscreen=()=>setTv(document.fullscreenElement===root.current);document.addEventListener('fullscreenchange',onFullscreen);return()=>document.removeEventListener('fullscreenchange',onFullscreen);},[]);
  const controlPage=useLocation().pathname.replace(/\/$/,'')==='/turnaj/ovladani';
  const [user,setUser]=useState(null), [authReady,setAuthReady]=useState(false), [remoteReady,setRemoteReady]=useState(false), [existsRemote,setExistsRemote]=useState(false), [syncError,setSyncError]=useState(''), [saving,setSaving]=useState(0);
  const pokerAudio=usePokerAudio(state,!controlPage&&remoteReady&&existsRemote,setNotice);
  const [installPrompt,setInstallPrompt]=useState(null);
  const [installed,setInstalled]=useState(()=>window.matchMedia('(display-mode: standalone)').matches || Boolean(window.navigator.standalone));
  useEffect(()=>{
    if(!controlPage)return;
    const manifest=document.createElement('link');manifest.rel='manifest';manifest.href='/turnaj/manifest.webmanifest';document.head.appendChild(manifest);
    const icon=document.createElement('link');icon.rel='apple-touch-icon';icon.href='/turnaj/poker-icon-192.png';document.head.appendChild(icon);
    const theme=document.createElement('meta');theme.name='theme-color';theme.content='#071811';document.head.appendChild(theme);
    const prompt=e=>{e.preventDefault();setInstallPrompt(e);};
    const done=()=>{setInstalled(true);setInstallPrompt(null);};
    window.addEventListener('beforeinstallprompt',prompt);window.addEventListener('appinstalled',done);
    if('serviceWorker' in navigator)navigator.serviceWorker.register('/turnaj/poker-sw.js',{scope:'/turnaj/'}).catch(()=>setNotice('Instalace aplikace není dostupná. Ovládání v prohlížeči funguje dál.'));
    return()=>{manifest.remove();icon.remove();theme.remove();window.removeEventListener('beforeinstallprompt',prompt);window.removeEventListener('appinstalled',done);};
  },[controlPage]);
  async function installPoker(){
    if(!installPrompt){setNotice('V menu prohlížeče zvol Instalovat aplikaci nebo Přidat na plochu. Na iPhonu otevři stránku v Safari a použij Sdílet → Přidat na plochu.');return;}
    try{await installPrompt.prompt();await installPrompt.userChoice;setInstallPrompt(null);}catch{setNotice('Použij menu prohlížeče → Instalovat aplikaci nebo Přidat na plochu.');}
  }
  const canEdit=controlPage&&user?.email?.toLowerCase()==='radek.manek86@gmail.com'&&user.emailVerified;
  const remoteDoc=useMemo(()=>doc(db,'pokerTournaments','christmas-2026'),[]);
  useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setAuthReady(true);}),[]);
  useEffect(()=>{
    let active=true,unsubscribe=null,generation=0,serverRevision=0,lastServerAt=0,lastRestart=0,polling=false,listenerFailed=false,hasServerState=false,hasCachedState=false;
    const applySnapshot=(snap,fromListener)=>{
      if(!active)return;
      setRemoteReady(true);
      if(snap.metadata.fromCache){
        // Never replace a newer confirmed state with an old offline snapshot.
        if(!hasServerState&&!hasCachedState&&snap.exists()){
          hasCachedState=true;setExistsRemote(true);
          setLocalState(pokerTick({...pokerDefault(),...snap.data()}));
        }
        setSyncError('Čekám na spojení se serverem. Poslední známý stav zůstává zobrazený.');
        return;
      }
      hasServerState=true;lastServerAt=Date.now();
      if(fromListener){listenerFailed=false;serverRevision++;}
      setExistsRemote(snap.exists());setSyncError('');
      if(snap.exists()){
        const next=pokerTick({...pokerDefault(),...snap.data()});
        setLocalState(next);
        // Persist only received snapshots, not the four timer ticks per second.
        try{localStorage.setItem(POKER_KEY,JSON.stringify(next));}catch{}
      }
    };
    const connect=()=>{
      if(!active)return;
      lastRestart=Date.now();
      const id=++generation;
      unsubscribe?.();unsubscribe=null;
      unsubscribe=onSnapshot(remoteDoc,{includeMetadataChanges:true},snap=>{
        if(active&&id===generation)applySnapshot(snap,true);
      },()=>{
        if(!active||id!==generation)return;
        listenerFailed=true;setRemoteReady(true);
        setSyncError('Spojení s turnajem vypadlo. Automaticky se obnovuje…');
      });
    };
    const poll=async()=>{
      if(!active||controlPage||polling||navigator.onLine===false)return;
      polling=true;
      const revision=serverRevision;
      try{
        const snap=await getDocFromServer(remoteDoc);
        // A live update received during a pending read takes priority.
        if(active&&revision===serverRevision)applySnapshot(snap,false);
      }catch{
        if(active&&Date.now()-lastServerAt>35000)setSyncError('TV dočasně bez spojení. Zkouším obnovit připojení…');
      }finally{polling=false;}
    };
    const recover=()=>{
      if(!active||navigator.onLine===false)return;
      if(Date.now()-lastRestart>1000)connect();void poll();
    };
    const onVisible=()=>{if(document.visibilityState==='visible')recover();};
    const onOffline=()=>{if(active)setSyncError('Bez připojení k internetu. Čekám na obnovení…');};
    connect();
    const watchdog=setInterval(()=>{
      if(navigator.onLine===false)return;
      if(listenerFailed||(!controlPage&&Date.now()-lastServerAt>45000&&Date.now()-lastRestart>30000))connect();
      if(!controlPage)void poll();
    },15000);
    window.addEventListener('online',recover);
    window.addEventListener('offline',onOffline);
    window.addEventListener('focus',recover);
    window.addEventListener('pageshow',recover);
    document.addEventListener('visibilitychange',onVisible);
    return()=>{
      active=false;generation++;unsubscribe?.();clearInterval(watchdog);
      window.removeEventListener('online',recover);window.removeEventListener('offline',onOffline);
      window.removeEventListener('focus',recover);window.removeEventListener('pageshow',recover);
      document.removeEventListener('visibilitychange',onVisible);
    };
  },[remoteDoc,controlPage]);

  useEffect(()=>{
    if(controlPage||!navigator.wakeLock)return;
    let active=true,lock=null,requesting=false;
    const keepAwake=async()=>{
      if(!active||requesting||document.visibilityState!=='visible'||(lock&&!lock.released))return;
      requesting=true;
      try{
        const next=await navigator.wakeLock.request('screen');
        if(!active)await next.release();else lock=next;
      }catch{}finally{requesting=false;}
    };
    void keepAwake();
    document.addEventListener('visibilitychange',keepAwake);
    window.addEventListener('focus',keepAwake);
    return()=>{active=false;document.removeEventListener('visibilitychange',keepAwake);window.removeEventListener('focus',keepAwake);if(lock&&!lock.released)lock.release().catch(()=>{});};
  },[controlPage]);

  async function setState(update){
    if(!canEdit||!existsRemote||syncError)return;
    setSaving(n=>n+1);
    try{await runTransaction(db,async transaction=>{const snap=await transaction.get(remoteDoc);if(!snap.exists())throw new Error('Turnaj nebyl vytvořen.');const current=pokerTick({...pokerDefault(),...snap.data()});const next=typeof update==='function'?update(current):update;transaction.set(remoteDoc,next);});setNotice('');return true;}catch{setNotice('Změna se neuložila. Ověř připojení, účet a pravidla Firestore.');}finally{setSaving(n=>n-1);}
  }
  async function initializeTournament(){
    if(!canEdit||syncError)return;
    setSaving(n=>n+1);
    try{await runTransaction(db,async transaction=>{const snap=await transaction.get(remoteDoc);if(!snap.exists())transaction.set(remoteDoc,{...state,rebuyStack:state.startStack,addonStack:state.startStack,running:false,deadline:null});});}catch{setNotice('Turnaj se nepodařilo vytvořit. Nejdřív publikuj pravidla Firestore.');}finally{setSaving(n=>n-1);}
  }

  useEffect(()=>{const timer=setInterval(()=>setLocalState(s=>pokerTick(s)),250);return()=>clearInterval(timer);},[]);
  const level=state.levels[state.index], next=state.levels[state.index+1];
  const money=n=>new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:0}).format(n)+' Kč';
  const clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  const rebuy=pokerRebuy(state);
  const totalChips=(state.players+rebuy.count)*state.startStack;
  const average=state.remaining>0?Math.round(totalChips/state.remaining):0;
  const {pool,feePerEntry,totalFee}=pokerPrizepool(state);
  const shares=state.payouts.split(/[,;\s]+/).filter(Boolean).map(Number);
  const valid=shares.length>0&&shares.length<=state.players&&shares.every(x=>Number.isFinite(x)&&x>0)&&Math.abs(shares.reduce((a,b)=>a+b,0)-100)<0.001;
  const paid=shares.map(x=>Math.floor(pool*x/100)); if(valid)paid[0]+=pool-paid.reduce((a,b)=>a+b,0);
  const setSeconds=n=>setState(s=>({...s,seconds:Math.max(0,n),deadline:s.running?Date.now()+Math.max(0,n)*1000:null}));
  const go=index=>setState(s=>({...s,index,seconds:s.levels[index].minutes*60,deadline:s.running?Date.now()+s.levels[index].minutes*60000:null}));
  const field=(key,label)=> <label>{label}<input type="number" min={key==='players'?1:0} value={state[key]} onChange={e=>{const n=Math.max(key==='players'?1:0,Math.floor(Number(e.target.value)||0));setState(s=>({...s,[key]:key==='remaining'?Math.min(n,s.players):key==='fee'?Math.min(n,s.entry):n,...(key==='entry'?{fee:Math.min(s.fee||0,n)}:{}),...(key==='players'?{remaining:Math.min(s.remaining,n)}:{})}));}}/></label>;
  const editLevel=(i,key,value)=>setState(s=>({...s,levels:s.levels.map((l,j)=>j===i?{...l,[key]:value}:l)}));
  const roster=Array.isArray(state.roster)?state.roster:[];
  const rosterBusy=saving>0||!existsRemote||Boolean(syncError);
  async function addPlayer(e){
    e.preventDefault();const name=newPlayer.trim().replace(/\s+/g,' ');if(!name||rosterBusy)return;
    const player={id:crypto.randomUUID(),name,paid:false};
    const ok=await setState(s=>({...s,roster:[...(s.roster||[]),player],seatingDraw:null,showSeating:false}));
    if(ok)setNewPlayer('');
  }
  function removePlayer(player){
    if(!window.confirm(`Odstranit hráče ${player.name} ze seznamu?${state.seatingDraw?' Dosavadní losování se zruší.':''}`))return;
    setState(s=>({...s,roster:(s.roster||[]).filter(p=>p.id!==player.id),seatingDraw:null,showSeating:false}));
  }
  function drawPlayers(){
    if(rosterBusy||!roster.length)return;
    if(state.seatingDraw&&!window.confirm('Losovat znovu? Stoly a místa se náhodně promíchají.'))return;
    setState(s=>({...s,seatingDraw:{id:crypto.randomUUID(),startedAt:Date.now()+1000,seats:pokerDrawPlayers(s.roster||[])},showPlayers:true,showSeating:true}));
  }
  useEffect(()=>{if(!controlPage&&(!state.showPlayers||tv))playersDialog.current?.close();},[controlPage,state.showPlayers,tv]);
  async function toggleTv(){if(tv){setTv(false);if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});}else{setTv(true);try{await root.current.requestFullscreen();}catch{setNotice('TV zobrazení je zapnuté. Celou obrazovku můžeš otevřít také klávesou F11.');}}}
  return <div ref={root} className={`poker-page ${tv?'poker-tv':''}`}>
    <style>{`
.poker-page .poker-check{display:flex;flex-direction:row;align-items:center;gap:10px}.poker-page .poker-check input{width:20px;height:20px;accent-color:#e8c577}.poker-roster-row{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid #ffffff18}.poker-roster-row>strong{flex:1;min-width:150px}.poker-roster-form{display:flex;gap:12px;margin:20px 0}.poker-roster-form input{flex:1}.poker-tables{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.poker-table-wrap{position:relative;height:330px;min-width:0}.poker-felt{position:absolute;inset:16% 12%;border:12px solid #4b3224;border-radius:48%;background:radial-gradient(ellipse,#24664d,#0c3527);box-shadow:0 8px 24px #0008,inset 0 0 0 2px #b99a58;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#e8c577}.poker-felt strong{font-size:24px;letter-spacing:.1em}.poker-felt span{opacity:.5}.poker-seat{position:absolute;transform:translate(-50%,-50%);width:25%;min-height:62px;border:1px solid #617367;border-radius:12px;background:#12271f;padding:7px;text-align:center;font-size:13px;overflow-wrap:anywhere;box-shadow:0 3px 12px #0005}.poker-seat b{display:block;color:#e8c577;font-size:12px;margin-bottom:3px}.poker-seat-filled{border-color:#dfbd78;background:#203e30;animation:poker-reveal .35s ease-out}.poker-seat span{display:block}.poker-seating-screen{max-width:1500px;margin:24px auto}.poker-seating-screen h2{color:#efd18b}.poker-page .poker-players-dialog{width:min(1200px,96vw)}@keyframes poker-reveal{from{opacity:0;scale:.85}to{opacity:1;scale:1}}@media(prefers-reduced-motion:reduce){.poker-seat-filled{animation:none}}@media(max-width:700px){.poker-tables{grid-template-columns:1fr}.poker-table-wrap{height:320px}.poker-seat{font-size:12px}.poker-roster-form{flex-wrap:wrap}}

.poker-page .poker-info{width:min(850px,94vw);max-height:88vh;overflow:auto;border:1px solid #73835c;border-radius:24px;background:#10291e;color:#f5f0dc;padding:28px;box-shadow:0 24px 80px #0008}.poker-info::backdrop{background:#000b}.poker-info-head{display:flex;align-items:center;justify-content:space-between;gap:15px}.poker-info-head h2{margin:0}.poker-info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:20px 0 0}.poker-info-grid>div{padding:16px;background:#ffffff07;border-radius:12px}.poker-info-grid dt{font-size:13px;color:#bed0c3;margin-bottom:6px}.poker-info-grid dd{margin:0;font-size:18px;font-weight:700;line-height:1.4}.poker-page{min-height:100vh;background:radial-gradient(ellipse at top,#184536,#071811 65%);color:#f5f0dc;font-family:Inter,system-ui,sans-serif;padding:28px;box-sizing:border-box;overflow:auto}.poker-page *{box-sizing:border-box}.poker-page button,.poker-page input{font:inherit}.poker-page button{cursor:pointer;border:1px solid #476555;background:#203c30;color:#fff;border-radius:12px;padding:11px 17px;font-weight:700}.poker-page button:disabled{opacity:.35;cursor:default}.poker-page .poker-gold{background:#e8c577;color:#17251b;border-color:#e8c577}.poker-page header{display:flex;justify-content:space-between;align-items:center;gap:20px;max-width:1400px;margin:auto}.poker-page header img{width:76px;height:76px;object-fit:contain}.poker-brand{display:flex;gap:18px;align-items:center}.poker-wall-clock{flex-shrink:0;text-align:center;padding:10px 18px;background:#ffffff08;border:1px solid #49604a;border-radius:14px}.poker-wall-clock span{display:block;color:#b4cabb;font-size:12px;letter-spacing:.08em;text-transform:uppercase}.poker-wall-clock time{display:block;font-size:clamp(25px,3vw,44px);line-height:1.2;font-weight:800;font-variant-numeric:tabular-nums;color:#f4d995}.poker-tv .poker-wall-clock time{font-size:clamp(32px,3.8vw,60px)}.poker-page h1{font-size:clamp(20px,3vw,36px);margin:6px 0}.poker-kicker{text-transform:uppercase;color:#dfbd78;letter-spacing:.18em;font-size:12px}.poker-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:18px 0}.poker-board{max-width:1400px;margin:30px auto;display:grid;grid-template-columns:2fr 1fr;gap:22px}.poker-card{background:linear-gradient(135deg,#153429,#0c231a);border:1px solid #49604a;border-radius:24px;padding:25px;box-shadow:0 20px 60px #0003}.poker-clock{text-align:center;position:relative}.poker-count{font-variant-numeric:tabular-nums;font-size:clamp(78px,13vw,180px);line-height:1.2;font-weight:800;color:#f4d995;letter-spacing:-.04em}.poker-blinds{font-size:clamp(30px,5vw,65px);font-weight:800;margin:12px 0}.poker-blind-display{margin:8px 0 12px}.poker-blind-line{display:flex;align-items:flex-start;justify-content:center;gap:clamp(5px,1.3vw,22px)}.poker-blind-part{min-width:0;flex:0 1 auto;display:flex;flex-direction:column;align-items:center;gap:3px}.poker-blind-label{font-size:clamp(10px,1.2vw,18px);font-weight:800;letter-spacing:.04em;color:#bed0c3;white-space:nowrap}.poker-blind-number,.poker-blind-separator{font-size:clamp(23px,4.1vw,65px);font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap}.poker-blind-separator{color:#bdab79;align-self:flex-start;margin-top:clamp(17px,1.9vw,29px)}.poker-blind-number{color:#f5f0dc}.poker-blind-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 9px;min-height:31px}.poker-blind-chip-group{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font-size:clamp(15px,1.5vw,24px);color:#f5f0dc}.poker-blind-display .poker-chip-token,.poker-tv .poker-blind-display .poker-chip-token{width:clamp(24px,2.4vw,40px);height:clamp(24px,2.4vw,40px);border-width:3px}.poker-blind-total{margin-top:8px;font-size:clamp(16px,1.6vw,25px);color:#bed0c3}.poker-blind-total strong{color:#efd18b}.poker-tv .poker-blind-number,.poker-tv .poker-blind-separator{font-size:clamp(26px,4.2vw,72px)}@media(max-width:500px){.poker-blind-line{gap:4px}.poker-blind-number,.poker-blind-separator,.poker-tv .poker-blind-number,.poker-tv .poker-blind-separator{font-size:clamp(17px,4.7vw,24px)}.poker-blind-label{font-size:9px}.poker-blind-separator{margin-top:13px}}.poker-sub{color:#b4cabb}.poker-chip{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:6px dashed #f4dcac;background:#ac3540;border-radius:50%;margin:0 5px;box-shadow:0 4px 0 #0005;font-weight:bold}.poker-chip:nth-child(2){background:#256854}.poker-chip:nth-child(3){background:#253c63}.poker-chip-legend{display:flex;justify-content:center;align-items:center;gap:clamp(12px,1.5vw,25px);flex-wrap:wrap;margin:0 auto 12px}.poker-chip-value{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;font-size:clamp(20px,2.1vw,34px);font-variant-numeric:tabular-nums;color:#f5f0dc}.poker-chip-value strong{font-weight:800}.poker-chip-token{display:inline-block;width:clamp(35px,3vw,52px);height:clamp(35px,3vw,52px);border:5px dashed #b6b6b6;border-radius:50%;box-shadow:0 2px 0 #0008,inset 0 0 0 1px #0005;flex-shrink:0}.poker-tv .poker-chip-value{font-size:clamp(23px,2.6vw,42px)}.poker-tv .poker-chip-token{width:clamp(38px,3.3vw,60px);height:clamp(38px,3.3vw,60px)}.poker-stats{display:grid;grid-template-columns:1fr 1fr;gap:12px}.poker-stat{padding:16px;background:#ffffff08;border-radius:14px}.poker-stat strong{display:block;font-size:26px;color:#efd18b;margin-top:8px}.poker-payout{display:flex;justify-content:space-between;padding:14px 0;border-bottom:1px solid #ffffff16}.poker-page h2{font-size:20px;margin:0 0 18px}.poker-settings{max-width:1400px;margin:20px auto}.poker-fields{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.poker-page label{display:flex;flex-direction:column;gap:7px;color:#bed0c3;font-size:14px}.poker-page input{width:100%;border:1px solid #53725e!important;border-radius:8px;background:#0c2118!important;color:#fff!important;padding:10px;min-width:0}.poker-time-input{width:115px!important}.poker-levels{overflow:auto;margin-top:25px}.poker-page table{width:100%;border-collapse:collapse;min-width:560px}.poker-page th,.poker-page td{padding:8px;text-align:left}.poker-page tr.poker-current{background:#e8c57720}.poker-page td input{max-width:130px}.poker-foot{max-width:1400px;margin:auto;text-align:center;color:#adc3b3;font-size:13px}.poker-error{color:#ffb6a4;margin:15px auto;text-align:center}.poker-tv .poker-count{font-size:clamp(110px,16vw,250px)}.poker-tv .poker-board{max-width:1700px}.poker-tv header{max-width:1700px}.poker-tv .poker-settings,.poker-tv .poker-edit,.poker-tv .poker-foot{display:none}@media(max-width:800px){.poker-page{padding:16px}.poker-page header{flex-direction:column;align-items:flex-start}.poker-board{grid-template-columns:1fr}.poker-fields{grid-template-columns:1fr 1fr}.poker-brand img{width:60px!important;height:60px!important}.poker-card{padding:18px}}
`}</style>
    <header><div className="poker-brand"><img src="/logo.png" alt="ASK Lipůvka"/><div><div className="poker-kicker">♠ Vánoční pokerový večer ♦</div><h1>Vánoční turnaj v pokeru ASK Lipůvka</h1><span className="poker-sub">19. prosince 2026 · sraz v 15:00 · začátek v 15:30 · Areál ASK Lipůvka</span></div></div>{!controlPage&&<PokerWallClock/>}<div className="poker-actions">{!controlPage&&!tv&&<><button onClick={()=>infoDialog.current?.showModal()}>Info o turnaji ⓘ</button>{state.showPlayers&&<button onClick={()=>playersDialog.current?.showModal()}>Seznam hráčů</button>}</>}{!controlPage&&<button aria-pressed={pokerAudio.enabled} onClick={pokerAudio.toggle}>{pokerAudio.enabled?'🔊 Zvuk zapnutý':'🔇 Zapnout zvuk'}</button>}<button onClick={toggleTv}>{tv?'Zpět z TV':'Celá obrazovka ⛶'}</button>{canEdit&&!tv&&<button onClick={()=>setSettings(!settings)}>{settings?'Skrýt nastavení':'Nastavení turnaje'}</button>}</div></header>
    {controlPage&&<section className="poker-card poker-settings"><h2>Ovládání turnaje</h2>{!installed&&<div className="poker-actions"><button className="poker-gold" onClick={installPoker}>📲 Instalovat POKER ovladač</button></div>}<a href="/turnaj" target="_blank" rel="noreferrer" style={{color:'#efd18b'}}>Otevřít TV obrazovku ↗</a>{!authReady?<p>Ověřuji přihlášení…</p>:!user?<button onClick={()=>signInWithPopup(auth,googleProvider).catch(()=>setNotice('Přihlášení se nepodařilo. Povol vyskakovací okno a zkus to znovu.'))}>Přihlásit přes Google</button>:<><p>{user.email} {canEdit?'· správce turnaje':'· tento účet nemá právo měnit turnaj'}</p><button onClick={()=>signOut(auth)}>Odhlásit</button></>}{canEdit&&remoteReady&&!existsRemote&&!syncError&&<button disabled={saving>0} onClick={initializeTournament}>Vytvořit sdílený turnaj z tohoto nastavení</button>}<p>{saving>0?'Ukládám změny…':existsRemote&&!syncError?'Připojeno · změny se přenášejí na TV':''}</p></section>}
    {(!remoteReady||!existsRemote||syncError)&&<p className="poker-error" role="status">{syncError||(!remoteReady?'Načítám turnaj…':'Turnaj zatím není vytvořený. Správce ho připraví v ovládání.')}</p>}
    {notice&&<div className="poker-error" role="status">{notice}</div>}
    {canEdit&&existsRemote&&!tv&&<section className="poker-card poker-settings"><h2>Seznam hráčů · {roster.length}</h2><label className="poker-check"><input type="checkbox" disabled={rosterBusy} checked={Boolean(state.showPlayers)} onChange={e=>{const checked=e.target.checked;setState(s=>({...s,showPlayers:checked,...(!checked?{showSeating:false}:{})}));}}/>Zobrazit seznam hráčů na TV</label><p className="poker-sub">Zaplaceno {roster.filter(p=>p.paid).length} / {roster.length} hráčů. Evidence zaplacení nemění prizepool ani počet hráčů ve hře.</p><form className="poker-roster-form" onSubmit={addPlayer}><input aria-label="Jméno nového hráče" placeholder="Jméno hráče" maxLength={80} value={newPlayer} onChange={e=>setNewPlayer(e.target.value)}/><button className="poker-gold" disabled={rosterBusy||!newPlayer.trim()}>+ Přidat hráče</button></form>{roster.map(p=><div className="poker-roster-row" key={p.id}><strong>{p.name}</strong><label className="poker-check"><input type="checkbox" checked={Boolean(p.paid)} disabled={rosterBusy} onChange={e=>{const checked=e.target.checked;setState(s=>({...s,roster:s.roster.map(row=>row.id===p.id?{...row,paid:checked}:row)}));}}/>Zaplaceno</label><button disabled={rosterBusy} onClick={()=>removePlayer(p)}>Odstranit</button></div>)}<div className="poker-actions"><button className="poker-gold" disabled={rosterBusy||!roster.length} onClick={drawPlayers}>{state.seatingDraw?'Losovat znovu':'Losovat stoly'}</button><button onClick={()=>playersDialog.current?.showModal()}>Náhled seznamu a stolů</button><button disabled={rosterBusy||!state.seatingDraw} onClick={()=>setState(s=>({...s,showSeating:!s.showSeating,showPlayers:true}))}>{state.showSeating?'Na TV vrátit časomíru':'Na TV zobrazit stoly'}</button></div><p className="poker-sub">Losují se všichni ze seznamu, nejvýše 8 u stolu. Přidání nebo odebrání jména zruší staré losování. HRÁČI −1 slouží dál pro vypadnutí z turnaje.</p></section>}
    {!controlPage&&existsRemote&&state.showPlayers&&state.showSeating&&state.seatingDraw&&<section className="poker-card poker-seating-screen"><h2>Rozlosování hráčů</h2><PokerSeating draw={state.seatingDraw}/></section>}
    {remoteReady&&existsRemote&&(controlPage||!state.showPlayers||!state.showSeating||!state.seatingDraw)&&<main className="poker-board"><section className="poker-card poker-clock"><div className="poker-chip-legend" aria-label="Hodnoty žetonů">{pokerChips.map(chip=><span className="poker-chip-value" key={chip.name} title={chip.name} aria-label={chip.name+' '+chip.value}><span className="poker-chip-token" style={{backgroundColor:chip.color}} aria-hidden="true"/><strong>{chip.value.toLocaleString('cs-CZ')}</strong></span>)}</div><p className="poker-kicker">{level.break?'Přestávka':`Level ${state.levels.slice(0,state.index+1).filter(l=>!l.break).length}`}{!state.running?' · pozastaveno':''}</p><div className="poker-count" aria-label="Zbývající čas">{clock(state.seconds)}</div><PokerBlinds level={level} anteMode={state.anteMode}/><p className="poker-sub">{next?`Následuje: ${next.break?'přestávka':`${next.small.toLocaleString('cs-CZ')} / ${next.big.toLocaleString('cs-CZ')}${state.anteMode==='bb'?` + ${next.big.toLocaleString('cs-CZ')}`:next.ante>0?` · ante ${next.ante.toLocaleString('cs-CZ')}`:''}`} (${next.minutes} min)`:'Poslední level'}</p><div className="poker-actions" style={{display:canEdit&&existsRemote&&!syncError?undefined:'none'}}><button disabled={state.index===0} onClick={()=>go(state.index-1)}>← Předchozí</button><button className="poker-gold" disabled={state.seconds===0&&!state.running} onClick={()=>setState(s=>({...s,running:!s.running,deadline:!s.running?Date.now()+s.seconds*1000:null}))}>{state.running?'Pozastavit':'Spustit / pokračovat'}</button><button disabled={!next} onClick={()=>go(state.index+1)}>Další →</button></div>{canEdit&&existsRemote&&!syncError&&<div className="poker-actions" aria-label="Počet hráčů ve hře"><span style={{alignSelf:'center',fontWeight:700}}>HRÁČI: {state.remaining}</span><button disabled={saving>0||state.remaining<=0} onClick={()=>setState(s=>({...s,remaining:Math.max(0,s.remaining-1)}))}>−1</button><button disabled={saving>0||state.remaining>=state.players} onClick={()=>setState(s=>({...s,remaining:Math.min(s.players,s.remaining+1)}))}>+1</button></div>}{canEdit&&existsRemote&&!syncError&&!tv&&<div className="poker-actions" aria-label="Ovládání rebuyů"><span style={{alignSelf:'center',fontWeight:700}}>REBUY: {rebuy.count} / {rebuy.max}</span><button aria-label="Odebrat jeden rebuy" disabled={saving>0||rebuy.count===0} onClick={()=>setState(s=>pokerChangeRebuy(s,-1))}>−1 rebuy</button><button className="poker-gold" disabled={saving>0||rebuy.available===0} onClick={()=>setState(s=>pokerChangeRebuy(s,1))}>+1 rebuy</button></div>}<div className="poker-actions poker-edit" style={{display:canEdit&&existsRemote&&!syncError?undefined:'none'}}><button onClick={()=>setSeconds(state.seconds-60)}>−1 min</button><button onClick={()=>setSeconds(state.seconds+60)}>+1 min</button><input className="poker-time-input" aria-label="Nový čas minuty a sekundy" value={time} onChange={e=>setTime(e.target.value)} placeholder="12:30"/><button onClick={()=>{if(!/^\d{1,4}:[0-5]\d$/.test(time)){setNotice('Čas zadej jako minuty:sekundy, například 12:30.');return;}const [m,s]=time.split(':').map(Number);setSeconds(m*60+s);setNotice('');}}>Nastavit čas</button></div></section>
    <aside className="poker-card"><div className="poker-stats"><div className="poker-stat">Prizepool<strong>{money(pool)}</strong></div><div className="poker-stat">Hráči ve hře<strong>{state.remaining} / {state.players}</strong></div></div><p className="poker-sub">Startovací stack: <strong>{state.startStack.toLocaleString('cs-CZ')}</strong></p><div className="poker-stat">Průměrný stack<strong>{state.remaining>0?average.toLocaleString('cs-CZ'):'—'}</strong></div><h2 style={{marginTop:30}}>Výplatní struktura</h2>{valid?paid.map((amount,i)=><div className="poker-payout" key={i}><span>{i+1}. místo <small className="poker-sub">({shares[i]} %)</small></span><strong>{money(amount)}</strong></div>):<p className="poker-error">Procenta musí mít součet 100 % a počet míst nesmí převýšit počet hráčů.</p>}<p className="poker-sub">{rebuy.perPlayer>0?`Rebuy: ${rebuy.count} / ${rebuy.max} · ${money(rebuy.price)}`:'Freezeout · další rebuy není povolen'}{rebuy.perPlayer===0&&rebuy.count>0?` · zaznamenáno: ${rebuy.count}`:''}</p></aside></main>}
    {settings&&!tv&&canEdit&&existsRemote&&!syncError&&<section className="poker-card poker-settings"><h2>Nastavení turnaje</h2><div className="poker-actions"><button aria-pressed={state.anteMode==='bb'} className={state.anteMode==='bb'?'poker-gold':''} onClick={()=>setState(s=>({...s,anteMode:'bb'}))}>BB ante = big blind</button><button aria-pressed={state.anteMode==='custom'} className={state.anteMode==='custom'?'poker-gold':''} onClick={()=>setState(s=>({...s,anteMode:'custom'}))}>Vlastní ante podle levelu</button></div><p className="poker-sub">{state.anteMode==='bb'?'Ante platí pouze hráč na BB, automaticky ve výši big blindu.':'Částku ante uprav u jednotlivých levelů v tabulce. Hodnota 0 znamená bez ante.'}</p><div className="poker-fields">{field('players','Zaplacené vstupy / počet hráčů')}{field('remaining','Hráči zbývající ve hře')}{field('entry','Vstupné včetně fee (Kč)')}<label style={{justifyContent:'center'}}><span><input type="checkbox" style={{width:'auto',marginRight:8}} checked={Boolean(state.feeEnabled)} onChange={e=>{const enabled=e.target.checked;setState(s=>({...s,feeEnabled:enabled}));}}/>Odečítat fee za vstup</span></label>{field('fee','Fee z jednoho vstupu (Kč)')}{field('startStack','Startovací stack (žetony)')}{field('rebuyLimit','Povolené rebuye na hráče (0 = freezeout)')}<label>Cena rebuy (Kč, prázdné = vstupné)<input type="number" min="0" placeholder={String(state.entry)} value={state.rebuyPriceOverride??''} onChange={e=>{const price=e.target.value===''?null:Math.max(0,Math.floor(Number(e.target.value)||0));setState(s=>({...s,rebuyPriceOverride:price}));}}/></label>{field('extra','Příspěvek do prizepoolu (Kč)')}<label>Výplaty v % (např. 50, 30, 20)<input value={state.payouts} onChange={e=>{const payouts=e.target.value;setState(s=>({...s,payouts}));}}/></label></div><p className="poker-sub">Fee: {state.feeEnabled?`${money(feePerEntry)} za vstup · celkem ${money(totalFee)}`:'bez fee'}. Z jednoho vstupu jde do výher {money(state.entry-feePerEntry)}. {rebuy.perPlayer>0?`Rebuy: ${rebuy.count} / ${rebuy.max}, zbývá ${rebuy.available} · ${money(rebuy.price)} jde celé do výher. Každý rebuy přidá jeden startovací stack.`:'Další rebuye nejsou povoleny.'} Add-on není povolen.</p><p className="poker-sub">Limit je souhrnný (počet hráčů × povolené rebuye na hráče). O dodržení limitu jednotlivých hráčů se stará pořadatel; počet hráčů ve hře se upravuje samostatně.</p><p className="poker-sub">Délka levelu se použije při jeho dalším spuštění. Zbývající čas aktuálního levelu uprav nahoře. Přestávky se spouští a ukončují automaticky.</p><div className="poker-levels"><table><thead><tr><th>Úsek</th><th>Small blind</th><th>Big blind</th><th>{state.anteMode==='bb'?'BB ante':'Vlastní ante'}</th><th>Minuty</th><th></th></tr></thead><tbody>{state.levels.map((l,i)=><tr key={i} className={i===state.index?'poker-current':''}><td>{l.break?'☕ Přestávka':`Blindy ${i+1}`}</td>{['small','big','ante'].map(k=><td key={k}>{!l.break&&(k==='ante'&&state.anteMode==='bb'?<span>{l.big}</span>:<input type="number" min="0" step="100" aria-label={`${k} úsek ${i+1}`} value={l[k]} onChange={e=>editLevel(i,k,Math.max(0,Math.round((Number(e.target.value)||0)/100)*100))}/>)}</td>)}<td><input type="number" min="1" max="240" aria-label={`Délka úseku ${i+1}`} value={l.minutes} onChange={e=>editLevel(i,'minutes',Math.max(1,Math.min(240,Math.floor(Number(e.target.value)||1))))}/></td><td><button disabled={state.running||state.levels.length===1||i<=state.index} onClick={()=>setState(s=>({...s,levels:s.levels.filter((_,j)=>j!==i)}))}>Odebrat</button></td></tr>)}</tbody></table></div><div className="poker-actions"><button onClick={()=>setState(s=>({...s,levels:[...s.levels,{small:10000,big:20000,ante:20000,minutes:30,break:false}]}))}>+ Level</button><button onClick={()=>setState(s=>({...s,levels:[...s.levels.slice(0,s.index+1),{break:true,minutes:10},...s.levels.slice(s.index+1)]}))}>+ Přestávka po aktuálním úseku</button><button onClick={()=>{if(window.confirm('Vynulovat čas a vrátit se na první level? Peníze a rozpis zůstanou.'))setState(s=>({...s,index:0,seconds:s.levels[0].minutes*60,running:false,deadline:null}));}}>Restart odpočtu</button></div></section>}
    <dialog ref={infoDialog} className="poker-info" aria-labelledby="poker-info-title" onClick={e=>{if(e.target===infoDialog.current)infoDialog.current.close();}}><div className="poker-info-head"><h2 id="poker-info-title">Info o turnaji</h2><button autoFocus onClick={()=>infoDialog.current.close()} aria-label="Zavřít informace">Zavřít ×</button></div><p className="poker-kicker">Vánoční turnaj · ASK Lipůvka</p><dl className="poker-info-grid"><div><dt>Hra</dt><dd>No Limit Texas Hold’em · {rebuy.perPlayer>0?'Rebuy':'Freezeout'}</dd></div><div><dt>Stoly</dt><dd>4 stoly po 8 hráčích · kapacita 32 míst</dd></div><div><dt>Rozdávání</dt><dd>Rozdává hráč na buttonu.</dd></div><div><dt>Místo</dt><dd>Areál ASK Lipůvka</dd></div><div><dt>Sraz</dt><dd>19. prosince 2026 v 15:00</dd></div><div><dt>Začátek</dt><dd>19. prosince 2026 v 15:30</dd></div>{existsRemote&&<><div><dt>Startovací stack</dt><dd>{state.startStack.toLocaleString('cs-CZ')}</dd></div><div><dt>Blindy</dt><dd>{[...new Set(state.levels.filter(l=>!l.break).map(l=>l.minutes))].join(' / ')} minut za level</dd></div><div><dt>{state.anteMode==='bb'?'BB ANTE':'ANTE'}</dt><dd>{state.anteMode==='bb'?'Ve výši big blindu · platí hráč na BB':'Vlastní ante podle jednotlivých levelů'}</dd></div><div><dt>Vstupné</dt><dd>{money(state.entry)}{state.feeEnabled&&feePerEntry>0?` · zahrnuje fee ${money(feePerEntry)}`:' · bez fee'}</dd></div><div><dt>Rebuy</dt><dd>{rebuy.perPlayer>0?`${rebuy.perPlayer}× na hráče · ${money(rebuy.price)} · ${state.startStack.toLocaleString('cs-CZ')} žetonů`:'Není povolen'}</dd></div><div><dt>Přestávky</dt><dd>{state.levels.filter(l=>l.break).length?state.levels.filter(l=>l.break).map(l=>`${l.minutes} min`).join(' / '):'Bez přestávek'}</dd></div></>}</dl>{existsRemote&&<section style={{marginTop:28}}><h2>Struktura blindů a přestávky</h2><div className="poker-levels"><table style={{minWidth:450}}><thead><tr><th>Level</th><th>Blindy</th><th>{state.anteMode==='bb'?'BB ANTE':'ANTE'}</th><th>Délka</th></tr></thead><tbody>{state.levels.map((l,i)=><tr key={i} className={i===state.index?'poker-current':''}><td>{l.break?'☕ Přestávka':state.levels.slice(0,i+1).filter(x=>!x.break).length}</td><td>{l.break?'—':`${l.small.toLocaleString('cs-CZ')} / ${l.big.toLocaleString('cs-CZ')}`}</td><td>{l.break?'—':(state.anteMode==='bb'?l.big:l.ante).toLocaleString('cs-CZ')}</td><td>{l.minutes} min</td></tr>)}</tbody></table></div></section>}</dialog>
    <dialog ref={playersDialog} className="poker-info poker-players-dialog" aria-labelledby="poker-players-title" onClick={e=>{if(e.target===playersDialog.current)playersDialog.current.close();}}><div className="poker-info-head"><h2 id="poker-players-title">Seznam hráčů</h2><button autoFocus onClick={()=>playersDialog.current.close()}>Zavřít ×</button></div>{(canEdit||state.showPlayers)&&<>{canEdit&&<div className="poker-actions"><button className="poker-gold" disabled={rosterBusy||!roster.length} onClick={drawPlayers}>{state.seatingDraw?'Losovat znovu':'Losovat'}</button></div>}{state.seatingDraw?<PokerSeating draw={state.seatingDraw}/>:<ol style={{paddingLeft:24,lineHeight:2}}>{roster.map(p=><li key={p.id}>{p.name}</li>)}</ol>}{!roster.length&&<p>Seznam hráčů je prázdný.</p>}</>}</dialog>
    <footer className="poker-foot">Sdílený turnaj · ovládání z mobilu se automaticky přenáší na tuto obrazovku. <a href="/" style={{color:'#efd18b'}}>Zpět na fotbalový web</a></footer>
  </div>;
}
export default function AskLipuvkaApp(){const location=useLocation();return ['/turnaj','/turnaj/ovladani'].includes(location.pathname.replace(/\/$/,''))?<PokerTournament/>:<AskLipuvkaWeb/>;}
