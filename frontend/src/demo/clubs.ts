import type { Club, KitColours } from '../stadium/types'

const kit = (shirt: string, shorts = shirt, socks = shirt): KitColours => ({ shirt, shorts, socks })
const logo = (file: string) => `/assets/logos/${file}`
const WHITE = '#f2f3f5'
const BLACK = '#17181a'
const allWhite = kit(WHITE)
const allBlack = kit(BLACK)

/** every club of the two professional leagues in 2026/27 with the main colour of its real shirts: home, away and third.
 *  Миньор and Ловеч play a level below and are counted in the second league here */
export const clubs = {
  arda: { name: 'Арда', league: 1, logo: logo('arda.webp'), kits: [kit('#93cff0', WHITE, '#b0e0ff'), kit('#191a5e'), allWhite] },
  botevPlovdiv: { name: 'Ботев Пловдив', league: 1, logo: logo('botev-plovdiv.svg'), kits: [kit('#f4c314', BLACK, BLACK), kit('#87cefa'), allBlack] },
  botevVratsa: { name: 'Ботев Враца', league: 1, logo: logo('botev-vratsa.svg'), kits: [kit('#138a4d'), kit(WHITE, '#d61c29', '#d61c29'), kit('#d61c29', WHITE, WHITE)] },
  chernoMore: { name: 'Черно море', league: 1, logo: logo('cherno-more.svg'), kits: [kit(WHITE, '#138a50', '#138a50'), kit('#9fcfff', WHITE, '#9fcfff'), kit('#4f2b83', '#4f2b83', BLACK)] },
  cska1948: { name: 'ЦСКА 1948', league: 1, logo: logo('cska-1948.svg'), kits: [kit('#cc1f2d', WHITE, '#cc1f2d'), kit(WHITE, '#cc1f2d', WHITE), allBlack] },
  cskaSofia: { name: 'ЦСКА София', league: 1, logo: logo('cska-sofia.svg'), kits: [kit('#ce1829'), allWhite, allBlack] },
  dunav: { name: 'Дунав', league: 1, logo: logo('dunav.webp'), kits: [kit(WHITE), allWhite, kit('#fa1da2')] },
  levski: { name: 'Левски София', league: 1, logo: logo('levski.svg'), kits: [kit('#1554cb'), kit('#efd478'), kit('#77bbff')] },
  lokomotivPlovdiv: { name: 'Локомотив Пловдив', league: 1, logo: logo('lokomotiv-plovdiv.svg'), kits: [allBlack, allWhite, kit('#80bfff')] },
  lokomotivSofia: { name: 'Локомотив София', league: 1, logo: logo('lokomotiv-sofia.svg'), kits: [kit('#d61c29', BLACK, '#d61c29'), allWhite, kit('#00daca')] },
  ludogorets: { name: 'Лудогорец', league: 1, logo: logo('ludogorets.svg'), kits: [kit('#008748'), kit('#fff542'), kit('#110066')] },
  septemvri: { name: 'Септември София', league: 1, logo: logo('septemvri.svg'), kits: [kit('#8b0c14', WHITE, '#8b0c14'), kit(WHITE, '#1c46d8', WHITE)] },
  slavia: { name: 'Славия', league: 1, logo: logo('slavia.svg'), kits: [allWhite, kit('#b92424', '#b92424', BLACK)] },
  spartakVarna: { name: 'Спартак Варна', league: 1, logo: logo('spartak-varna.svg'), kits: [kit('#1a56c4', WHITE, '#1a56c4'), kit(WHITE, '#1a56c4', WHITE), allBlack] },

  beroe: { name: 'Берое', league: 2, logo: logo('beroe.webp'), kits: [kit('#12804a'), allWhite] },
  chernomorets: { name: 'Черноморец Бургас', league: 2, logo: logo('chernomorets.webp'), kits: [kit('#10146a'), kit('#1c46e8')] },
  cskaSofia2: { name: 'ЦСКА София II', league: 2, logo: logo('cska-sofia.svg'), kits: [kit('#ce1829', WHITE, '#ce1829'), kit(WHITE, '#ce1829', WHITE), allBlack] },
  dobrudzha: { name: 'Добруджа', league: 2, logo: logo('dobrudzha.webp'), kits: [kit('#f1c416', '#146845', '#efc71b'), kit('#146845', '#f1c416', '#f1c416')] },
  etar: { name: 'Етър', league: 2, logo: logo('etar.webp'), kits: [kit('#5f1fb5'), kit('#2a2b2f'), allWhite] },
  fratria: { name: 'Фратрия', league: 2, logo: logo('fratria.webp'), kits: [kit('#b30024'), allWhite] },
  hebar: { name: 'Хебър Пазарджик', league: 2, logo: logo('hebar.webp'), kits: [kit('#0c7a3c'), allBlack, allWhite] },
  lokomotivGo: { name: 'Локомотив Горна Оряховица', league: 2, logo: logo('lokomotiv-go.webp'), kits: [kit(WHITE, BLACK, BLACK), kit(BLACK, BLACK, '#e4232c')] },
  ludogorets2: { name: 'Лудогорец II', league: 2, logo: logo('ludogorets.svg'), kits: [kit('#008748'), allWhite, allBlack] },
  marek: { name: 'Марек Дупница', league: 2, logo: logo('marek.webp'), kits: [kit('#d8182c'), kit(WHITE, '#1c46d8', WHITE)] },
  montana: { name: 'Монтана', league: 2, logo: logo('montana.webp'), kits: [kit('#1d4fc4'), kit('#f6dc1e'), allWhite] },
  nesebar: { name: 'Несебър', league: 2, logo: logo('nesebar.webp'), kits: [kit('#436eee'), allWhite] },
  pirin: { name: 'Пирин Благоевград', league: 2, logo: logo('pirin.webp'), kits: [kit('#0f7a43', WHITE, WHITE), allWhite] },
  rilski: { name: 'Рилски спортист', league: 2, logo: logo('rilski-sportist.webp'), kits: [kit('#14349b'), kit('#1c46e8', BLACK, BLACK)] },
  spartakPleven: { name: 'Спартак Плевен', league: 2, logo: logo('spartak-pleven.webp'), kits: [kit('#0a42e0'), allWhite] },
  sportist: { name: 'Спортист Своге', league: 2, logo: logo('sportist.webp'), kits: [kit('#436fff'), allBlack] },
  vihren: { name: 'Вихрен', league: 2, logo: logo('vihren.webp'), kits: [kit('#2c9656'), allWhite] },
  yantra: { name: 'Янтра', league: 2, logo: logo('yantra.webp'), kits: [kit('#0b7a30'), allWhite] },
  minyor: { name: 'Миньор Перник', league: 2, logo: logo('minyor.webp'), kits: [kit('#f2bf12', BLACK, '#f2bf12'), kit(BLACK, '#d0ff00', BLACK)] },
  lovech: { name: 'Ловеч', league: 2, logo: logo('lovech.webp'), kits: [kit('#1d2a5c'), allWhite] },
} satisfies Record<string, Club>
