/**
 * FinSight AI - Malaysian states and their zakat authorities (Nov 24).
 * The user picks a state in the profile (optional; no GPS or location permission is used).
 * Each state's religious council collects zakat and announces its own nisab, so the Zakat card
 * names the right body and links to it. Links were opened and checked on 24 Nov 2026; Perak's
 * site did not answer then, so it is listed without a link.
 */

const ZAKAT_BODIES = {
  johor: { state: 'Johor', body: 'Majlis Agama Islam Negeri Johor (MAINJ)', url: 'https://www.maij.gov.my/' },
  kedah: { state: 'Kedah', body: 'Lembaga Zakat Negeri Kedah', url: 'https://www.zakatkedah.com.my/' },
  kelantan: { state: 'Kelantan', body: 'Majlis Agama Islam dan Adat Istiadat Melayu Kelantan (MAIK)', url: 'https://www.e-maik.my/' },
  melaka: { state: 'Melaka', body: 'Pusat Zakat Melaka', url: 'https://www.izakat.com/' },
  negeri_sembilan: { state: 'Negeri Sembilan', body: 'Majlis Agama Islam Negeri Sembilan (MAINS)', url: 'https://portal.mains.gov.my/' },
  pahang: { state: 'Pahang', body: 'Pusat Kutipan Zakat Pahang', url: 'https://zakatpahang.my/' },
  perak: { state: 'Perak', body: 'Majlis Agama Islam dan Adat Melayu Perak (MAIPk)', url: null },
  perlis: { state: 'Perlis', body: 'Majlis Agama Islam dan Adat Istiadat Melayu Perlis (MAIPs)', url: 'https://www.maips.gov.my/' },
  pulau_pinang: { state: 'Pulau Pinang', body: 'Zakat Pulau Pinang (MAINPP)', url: 'https://zakat.mainpp.gov.my/' },
  sabah: { state: 'Sabah', body: 'Majlis Ugama Islam Sabah (MUIS)', url: 'https://www.zakat.sabah.gov.my/' },
  sarawak: { state: 'Sarawak', body: 'Tabung Baitulmal Sarawak', url: 'https://www.tbs.org.my/' },
  selangor: { state: 'Selangor', body: 'Lembaga Zakat Selangor (LZS)', url: 'https://www.zakatselangor.com.my/' },
  terengganu: { state: 'Terengganu', body: 'Majlis Agama Islam dan Adat Melayu Terengganu (MAIDAM)', url: 'https://www.maidam.gov.my/' },
  kuala_lumpur: { state: 'W.P. Kuala Lumpur', body: 'Pusat Pungutan Zakat (PPZ-MAIWP)', url: 'https://www.zakat.com.my/' },
  putrajaya: { state: 'W.P. Putrajaya', body: 'Pusat Pungutan Zakat (PPZ-MAIWP)', url: 'https://www.zakat.com.my/' },
  labuan: { state: 'W.P. Labuan', body: 'Pusat Pungutan Zakat (PPZ-MAIWP)', url: 'https://www.zakat.com.my/' },
};

/** [{ key, label }] for the profile list, in the usual order */
const STATES = Object.entries(ZAKAT_BODIES).map(([key, v]) => ({ key, label: v.state }));

module.exports = { ZAKAT_BODIES, STATES };
