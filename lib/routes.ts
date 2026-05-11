export const ROUTES = {
  home: '/',
  login: '/login',
  comingSoon: '/coming-soon',
  awardsInformation: '/awards',
  sunKudos: '/sun-kudos',
  profile: '/profile',
  adminDashboard: '/admin',
} as const;

export type RouteKey = keyof typeof ROUTES;
