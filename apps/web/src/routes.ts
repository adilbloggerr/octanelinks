import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
	index('routes/home.tsx'),
 route('about', 'routes/about.tsx'),
 route('services', 'routes/services.tsx'),
 route('team', 'routes/team.tsx'),
 route('portfolio', 'routes/portfolio.tsx'),
 route('achievements', 'routes/achievements.tsx'),
 route('contact', 'routes/contact.tsx'),
 route('partnerships', 'routes/partnerships.tsx'),
	route('sitemap.xml', 'routes/sitemap.xml.ts'),
	route('robots.txt', 'routes/robots.txt.ts'),
	route('llms.txt', 'routes/generated-llms.txt.ts'),
	route('admin', 'routes/admin.tsx'),
	route('api/octane-admin', 'routes/api.octane-admin.ts'),
	route('api/octane-admin/achievements', 'routes/api.achievement-admin.ts'),
	route('api/octane-achievements', 'routes/api.achievements.ts'),
	route('achievement-media/:id', 'routes/achievement-media.ts'),
	route('api/octane-visit', 'routes/api.octane-visit.ts'),
	route('api/enquiry', 'routes/api.enquiry.ts'),
	route('api/health', 'routes/api.health.ts'),
	route('api/*', 'routes/api.$.ts'),
] satisfies RouteConfig;
