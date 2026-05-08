export const ROUTES = {
  home: '/',
  login: '/login',
  awardsInformation: '/awards-information',
  sunKudos: '/sun-kudos',
  profile: '/profile',
  adminDashboard: '/admin',
} as const;

export type RouteKey = keyof typeof ROUTES;
