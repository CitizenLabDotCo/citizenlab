// The geocoder behind the location endpoints is a third party. Answering for it
// keeps the tests off the network and lets them run without an API key. A spec
// that needs other answers stubs the endpoints again, and the later stub wins.
const PLACES = [
  {
    address: 'Boulevard Anspach, Brussels, Belgium',
    lat: 50.8486,
    lng: 4.3499,
  },
  {
    address: 'Minnemeers 10, 9000 Gent, Belgium',
    lat: 51.059736,
    lng: 3.729047,
  },
  {
    address: 'Steenakker 34, 5411 Zeeland, Netherlands',
    lat: 51.692889,
    lng: 5.678635,
  },
];

const words = (text: string): string[] =>
  text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

const search = (text: string) =>
  PLACES.filter(({ address }) =>
    words(text).every((word) => words(address).includes(word))
  );

const nearest = (lat: number, lng: number) => {
  const distance = (place: { lat: number; lng: number }) =>
    Math.hypot(place.lat - lat, place.lng - lng);

  return [...PLACES].sort((a, b) => distance(a) - distance(b))[0];
};

const stub = (
  type: 'autocomplete' | 'geocode' | 'reverse_geocode',
  attributes: (params: URLSearchParams) => Record<string, unknown>
) => {
  cy.intercept('GET', `**/web_api/v1/location/${type}*`, (request) => {
    const params = new URL(request.url).searchParams;
    request.reply({ body: { data: { type, attributes: attributes(params) } } });
  });
};

export const stubGeocoder = () => {
  stub('autocomplete', (params) => ({
    results: search(params.get('input') ?? '').map(({ address }) => address),
  }));

  stub('geocode', (params) => {
    const [place] = search(params.get('address') ?? '');
    return { location: place ? { lat: place.lat, lng: place.lng } : null };
  });

  stub('reverse_geocode', (params) => ({
    formatted_address: nearest(
      Number(params.get('lat')),
      Number(params.get('lng'))
    ).address,
  }));
};
