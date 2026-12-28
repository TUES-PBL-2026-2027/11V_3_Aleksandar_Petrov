import type { KitColours } from '../stadium/types'

const kit = (shirt: string, shorts = shirt, socks = shirt): KitColours => ({ shirt, shorts, socks })
const WHITE = '#f2f3f5'
const BLACK = '#17181a'
const allWhite = kit(WHITE)
const allBlack = kit(BLACK)

/** for a club made through the api, which has none here */
export const neutralKits = [allWhite, allBlack]

/** the main colour of every club's real shirts, by its catalog slug: home, away and maybe a third */
export const kits = {
  arda: [kit('#93cff0', WHITE, '#b0e0ff'), kit('#191a5e'), allWhite],
  botevPlovdiv: [kit('#f4c314', BLACK, BLACK), kit('#87cefa'), allBlack],
  botevVratsa: [kit('#138a4d'), kit(WHITE, '#d61c29', '#d61c29'), kit('#d61c29', WHITE, WHITE)],
  chernoMore: [kit(WHITE, '#138a50', '#138a50'), kit('#9fcfff', WHITE, '#9fcfff'), kit('#4f2b83', '#4f2b83', BLACK)],
  cska1948: [kit('#cc1f2d', WHITE, '#cc1f2d'), kit(WHITE, '#cc1f2d', WHITE), allBlack],
  cskaSofia: [kit('#ce1829'), allWhite, allBlack],
  dunav: [kit(WHITE), allWhite, kit('#fa1da2')],
  levski: [kit('#1554cb'), kit('#efd478'), kit('#77bbff')],
  lokomotivPlovdiv: [allBlack, allWhite, kit('#80bfff')],
  lokomotivSofia: [kit('#d61c29', BLACK, '#d61c29'), allWhite, kit('#00daca')],
  ludogorets: [kit('#008748'), kit('#fff542'), kit('#110066')],
  septemvri: [kit('#8b0c14', WHITE, '#8b0c14'), kit(WHITE, '#1c46d8', WHITE)],
  slavia: [allWhite, kit('#b92424', '#b92424', BLACK)],
  spartakVarna: [kit('#1a56c4', WHITE, '#1a56c4'), kit(WHITE, '#1a56c4', WHITE), allBlack],

  beroe: [kit('#12804a'), allWhite],
  chernomorets: [kit('#10146a'), kit('#1c46e8')],
  cskaSofia2: [kit('#ce1829', WHITE, '#ce1829'), kit(WHITE, '#ce1829', WHITE), allBlack],
  dobrudzha: [kit('#f1c416', '#146845', '#efc71b'), kit('#146845', '#f1c416', '#f1c416')],
  etar: [kit('#5f1fb5'), kit('#2a2b2f'), allWhite],
  fratria: [kit('#b30024'), allWhite],
  hebar: [kit('#0c7a3c'), allBlack, allWhite],
  lokomotivGo: [kit(WHITE, BLACK, BLACK), kit(BLACK, BLACK, '#e4232c')],
  ludogorets2: [kit('#008748'), allWhite, allBlack],
  marek: [kit('#d8182c'), kit(WHITE, '#1c46d8', WHITE)],
  montana: [kit('#1d4fc4'), kit('#f6dc1e'), allWhite],
  nesebar: [kit('#436eee'), allWhite],
  pirin: [kit('#0f7a43', WHITE, WHITE), allWhite],
  rilski: [kit('#14349b'), kit('#1c46e8', BLACK, BLACK)],
  spartakPleven: [kit('#0a42e0'), allWhite],
  sportist: [kit('#436fff'), allBlack],
  vihren: [kit('#2c9656'), allWhite],
  yantra: [kit('#0b7a30'), allWhite],
  minyor: [kit('#f2bf12', BLACK, '#f2bf12'), kit(BLACK, '#d0ff00', BLACK)],
  lovech: [kit('#1d2a5c'), allWhite],
} satisfies Record<string, KitColours[]>
