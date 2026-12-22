export type GDSAnswer = 'tak' | 'nie'

export interface GDSQuestion {
  id: number
  question: string
  score: GDSAnswer
}

export const GDS30: GDSQuestion[] = [
  { id: 1, question: 'Myśląc o całym swoim życiu, czy jest Pan(i) z niego zadowolony(a)?', score: 'nie' },
  { id: 2, question: 'Czy zmniejszyła się liczba Pana(i) aktywności i zainteresowań?', score: 'tak' },
  { id: 3, question: 'Czy ma Pan(i) uczucie, że życie jest puste?', score: 'tak' },
  { id: 4, question: 'Czy często czuje się Pan(i) znudzony(a)?', score: 'tak' },
  { id: 5, question: 'Czy myśli Pan(i) z nadzieją o przyszłości?', score: 'nie' },
  { id: 6, question: 'Czy miewa Pan(i) natrętne myśli, których nie może się Pan(i) pozbyć?', score: 'tak' },
  { id: 7, question: 'Czy jest Pan(i) w dobrym nastroju przez większość czasu?', score: 'nie' },
  { id: 8, question: 'Czy obawia się Pan(i), że może się zdarzyć Panu(i) coś złego?', score: 'tak' },
  { id: 9, question: 'Czy przez większość czasu czuje się Pan(i) szczęśliwy(a)?', score: 'nie' },
  { id: 10, question: 'Czy często czuje się Pan(i) bezradny(a)?', score: 'tak' },
  { id: 11, question: 'Czy często jest Pan(i) niespokojny(a)?', score: 'tak' },
  { id: 12, question: 'Czy zamiast wyjść wieczorem z domu, woli Pan(i) w nim pozostać?', score: 'tak' },
  { id: 13, question: 'Czy często martwi się Pan(i) o przyszłość?', score: 'tak' },
  { id: 14, question: 'Czy czuje Pan(i), że ma więcej kłopotów z pamięcią niż inni ludzie?', score: 'tak' },
  { id: 15, question: 'Czy myśli Pan(i), że wspaniale jest żyć?', score: 'nie' },
  { id: 16, question: 'Czy często czuje się Pan(i) przygnębiony(a) i smutny(a)?', score: 'tak' },
  { id: 17, question: 'Czy obecnie czuje się Pan(i) gorszy(a) od innych ludzi?', score: 'tak' },
  { id: 18, question: 'Czy martwi się Pan(i) tym, co zdarzyło się w przeszłości?', score: 'tak' },
  { id: 19, question: 'Czy uważa Pan(i), że życie jest ciekawe?', score: 'nie' },
  { id: 20, question: 'Czy trudno jest Panu(i) realizować nowe pomysły?', score: 'tak' },
  { id: 21, question: 'Czy czuje się Pan(i) pełny(a) energii?', score: 'nie' },
  { id: 22, question: 'Czy uważa Pan(i), że sytuacja jest beznadziejna?', score: 'tak' },
  { id: 23, question: 'Czy myśli Pan(i), że ludzie są lepsi niż Pan(i)?', score: 'tak' },
  { id: 24, question: 'Czy drobne rzeczy często wyprowadzają Pana(ią) z równowagi?', score: 'tak' },
  { id: 25, question: 'Czy często chce się Panu(i) płakać?', score: 'tak' },
  { id: 26, question: 'Czy ma Pan(i) kłopoty z koncentracją uwagi?', score: 'tak' },
  { id: 27, question: 'Czy rano budzi się Pan(i) w dobrym nastroju?', score: 'nie' },
  { id: 28, question: 'Czy ostatnio unika Pan(i) spotkań towarzyskich?', score: 'tak' },
  { id: 29, question: 'Czy łatwo podejmuje Pan(i) decyzje?', score: 'nie' },
  { id: 30, question: 'Czy zdolność Pan(i) myślenia jest taka sama jak dawniej?', score: 'nie' },
]

export function calculateGDSScore(answers: Record<number, GDSAnswer>): number {
  return GDS30.reduce((total, item) => {
    return total + (answers[item.id] === item.score ? 1 : 0)
  }, 0)
}

export function interpretGDSScore(score: number): { title: string; explanation: string } {
  if (score >= 20) {
    return {
      title: 'Znacznie podwyższony wynik przesiewowy',
      explanation: 'Wynik mieści się w przedziale 20–30 punktów i może wskazywać na obecność objawów depresyjnych o większym nasileniu. Interpretacja wymaga uwzględnienia pełnego obrazu klinicznego.',
    }
  }

  if (score >= 10) {
    return {
      title: 'Podwyższony wynik przesiewowy',
      explanation: 'Wynik mieści się w przedziale 10–19 punktów i może wskazywać na obecność objawów depresyjnych o niewielkim nasileniu. Nie stanowi samodzielnej podstawy do rozpoznania klinicznego.',
    }
  }

  return {
    title: 'Wynik w niższym zakresie przesiewowym',
    explanation: 'Wynik mieści się w przedziale 0–9 punktów. Taki rezultat nie wyklucza jednak występowania trudności; należy go interpretować z uwzględnieniem stanu zdrowia i zgłaszanych objawów.',
  }
}



export const GDS_ADVICE: GDSAdviceCategory[] = [
  {
    minScore: 0,
    maxScore: 9,
    label: "Wynik w niższym zakresie przesiewowym",
    severity: "none",
    advice: [
      {
        id: 1,
        title: "Utrzymywanie regularnej aktywności fizycznej",
        description:
          "Aktywność dostosowana do stanu zdrowia i możliwości funkcjonalnych, na przykład regularne spacery, może wspierać sprawność fizyczną i dobrostan psychiczny."
      },
      {
        id: 2,
        title: "Podtrzymywanie kontaktów społecznych",
        description:
          "Regularny kontakt z rodziną, przyjaciółmi i innymi osobami z otoczenia może ograniczać poczucie osamotnienia i wspierać dobrostan."
      },
      {
        id: 3,
        title: "Kontynuowanie aktywności zgodnych z zainteresowaniami",
        description:
          "Warto uwzględniać w planie dnia aktywności zgodne z własnymi zainteresowaniami, takie jak czytanie, ogrodnictwo, muzyka, rękodzieło lub łamigłówki."
      },
      {
        id: 4,
        title: "Utrzymywanie regularnego rytmu dnia",
        description:
          "Regularne pory snu i posiłków, odpoczynek oraz aktywność dostosowana do możliwości mogą wspierać codzienne funkcjonowanie."
      },
      {
        id: 5,
        title: "Monitorowanie samopoczucia",
        description:
          "Warto obserwować utrzymujące się zmiany nastroju, poziomu energii i zainteresowania codziennymi aktywnościami. W przypadku pogorszenia samopoczucia wskazane jest skonsultowanie się ze specjalistą."
      }
    ]
  },
  {
    minScore: 10,
    maxScore: 19,
    label: "Podwyższony wynik przesiewowy",
    severity: "mild",
    advice: [
      {
        id: 1,
        title: "Rozmowa z zaufaną osobą",
        description:
          "Omówienie trudności z zaufaną osobą może ułatwić uzyskanie wsparcia i ograniczyć poczucie osamotnienia. Warto poinformować bliskich o utrzymującym się pogorszeniu samopoczucia."
      },
      {
        id: 2,
        title: "Stopniowe zwiększanie codziennej aktywności",
        description:
          "Warto rozpocząć od prostych czynności, takich jak krótki spacer, pielęgnacja roślin lub drobne obowiązki, a następnie stopniowo dostosowywać poziom aktywności do samopoczucia i możliwości."
      },
      {
        id: 3,
        title: "Planowanie aktywności sprawiających przyjemność",
        description:
          "Planowanie codziennych aktywności zgodnych z zainteresowaniami może wspierać stopniowy powrót do zaangażowania, nawet jeśli początkowo nie przynoszą one oczekiwanej satysfakcji."
      },
      {
        id: 4,
        title: "Dbanie o podstawowe potrzeby zdrowotne",
        description:
          "Zaleca się utrzymywanie regularnych pór snu i posiłków, uwzględnianie czasu na odpoczynek oraz ograniczanie nadmiernego obciążenia obowiązkami."
      },
      {
        id: 5,
        title: "Konsultacja ze specjalistą zdrowia psychicznego",
        description:
          "Wskazane może być omówienie obserwowanych trudności z psychologiem lub psychiatrą. Specjalista przeprowadzi ocenę i przedstawi możliwe formy dalszego wsparcia."
      }
    ]
  },
  {
    minScore: 20,
    maxScore: null,
    label: "Znacznie podwyższony wynik przesiewowy",
    severity: "severe",
    advice: [
      {
        id: 1,
        title: "Uzyskanie wsparcia od zaufanej osoby",
        description:
          "Warto poinformować zaufaną osobę o swoim samopoczuciu i poprosić o pomoc w codziennym funkcjonowaniu. Wsparcie bliskich może być istotne w okresie nasilonych trudności emocjonalnych."
      },
      {
        id: 2,
        title: "Pilna konsultacja ze specjalistą",
        description:
          "Zalecana jest pilna konsultacja psychiatryczna w celu przeprowadzenia pełnej oceny stanu psychicznego i ustalenia dalszego postępowania."
      },
      {
        id: 3,
        title: "Wsparcie w realizacji podstawowych potrzeb",
        description:
          "W miarę możliwości należy utrzymywać regularne posiłki i przyjmowanie płynów, dbać o higienę osobistą oraz odpoczynek. W przypadku trudności warto poprosić bliskich o pomoc."
      },
      {
        id: 4,
        title: "Ograniczenie nadmiernego obciążenia",
        description:
          "Warto ograniczyć liczbę obowiązków i skoncentrować się na najważniejszych, możliwych do wykonania czynnościach, uwzględniając czas na odpoczynek."
      },
      {
        id: 5,
        title: "Niezwłoczne uzyskanie pomocy w sytuacji zagrożenia",
        description:
          "W przypadku myśli samobójczych, myśli o samouszkodzeniu lub bezpośredniego zagrożenia bezpieczeństwa należy niezwłocznie skorzystać z pomocy ratunkowej: zadzwonić pod numer 112 lub zgłosić się do najbliższego szpitalnego oddziału ratunkowego."
      }
    ]
  }
];

export interface GDSAdvice {
  id: number;
  title: string;
  description: string;
}

export interface GDSAdviceCategory {
  minScore: number;
  maxScore: number | null;
  label: string;
  severity: string;
  advice: GDSAdvice[];
}

// Get advice based on GDS score
export function getGDSAdvice(score: number): GDSAdviceCategory | undefined {
  if (score < 0 || score > 30) return undefined;

  return GDS_ADVICE.find(
    category =>
      score >= category.minScore &&
      (category.maxScore === null || score <= category.maxScore)
  );
}