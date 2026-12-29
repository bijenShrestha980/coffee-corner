# PROJECT: COFFEE CORNER — PREMIUM BARISTA TRAINING SCHOOL WEBSITE & MANAGEMENT PLATFORM

Act as a senior full-stack software architect, UI/UX designer, creative director, security engineer, and experienced Next.js developer.

Your task is to design and build a complete, production-ready web application for **Coffee Corner – Cafe | Barista School**.

This is a professional barista training institute. The website must communicate expertise, creativity, premium coffee culture, professional training, and career opportunities in the coffee industry.

Do not build a generic coffee shop website. Build a premium educational institution website with a sophisticated coffee-inspired visual identity, an excellent user experience, and a powerful content management system.

---

# 1. FIRST PRIORITY: DESIGN SKILL & BRAND IDENTITY

## Mandatory: Use Claude Design Skill

Before writing any code:

1. Inspect the available Claude Design Skill and its instructions.
2. Activate and use the Design Skill throughout the design and implementation process.
3. Study the existing branding reference PDF carefully.
4. Establish a complete design system before implementing individual pages.
5. Use the design skill to create a distinctive, polished, high-end website rather than relying on generic component-library templates.

### Branding reference

The supplied branding document is:

`33 Coffee corner logo branding.pdf`

It contains the official Coffee Corner brand identity.

Treat this PDF as the primary source of truth for:

- Official logo.
- Logo proportions and spacing.
- Primary and secondary logo variations.
- Brand color palette.
- Typography direction.
- Brand visual language.
- Existing brand applications.

Do not redesign or distort the official logo.

Extract or reproduce the logo assets appropriately for web use. Prefer transparent SVG or high-quality PNG versions. If extraction is not possible, request a suitable original logo asset rather than creating an inaccurate replacement.

### Visual direction

Create a design that feels like a combination of:

- A premium specialty coffee brand.
- An international barista academy.
- A contemporary creative education institution.
- A luxury editorial website.

Use the following design principles:

**Colors**

- Deep espresso brown.
- Dark chocolate / burgundy brown.
- Warm caramel.
- Cream and off-white.
- Subtle beige and coffee-inspired neutral tones.

Use the exact brand colors from the PDF wherever they can be identified. Do not introduce unrelated colors.

**Typography**

Follow the typography direction in the branding PDF. Use suitable web fonts where necessary while maintaining the original brand character.

Typography should have:

- Elegant editorial headings.
- Strong, readable body text.
- Beautiful hierarchy.
- Generous whitespace.
- Carefully controlled letter spacing.

**Overall aesthetic**

- Premium.
- Minimal but expressive.
- Modern.
- Editorial.
- Warm.
- Professional.
- Visually memorable.
- Highly polished.

Avoid:

- Generic SaaS dashboard aesthetics.
- Generic coffee shop templates.
- Excessive gradients.
- Unnecessary rounded cards everywhere.
- Overused glassmorphism.
- Excessive animations that compromise usability.
- Cluttered layouts.

---

# 2. MOTION, ANIMATION & INTERACTIONS

The website should have a distinctive visual experience.

Use modern animation techniques and 3D elements thoughtfully.

### Required animation features

1. Smooth scrolling throughout the website.
2. Elegant page transitions.
3. Scroll-triggered reveal animations.
4. Parallax image effects.
5. Animated typography.
6. Staggered content entrance animations.
7. Interactive hover effects.
8. Animated navigation menu.
9. Smooth image transitions.
10. Subtle background motion.
11. Interactive buttons and micro-interactions.
12. Animated counters for statistics.
13. Scroll-based storytelling sections.

### 3D elements

Introduce tasteful 3D coffee-related elements:

- 3D coffee cup.
- Coffee beans floating or rotating subtly.
- Espresso pouring animation.
- Coffee machine or portafilter illustrations.
- Coffee-related 3D objects.
- Layered coffee illustrations.

Use Three.js / React Three Fiber where appropriate.

Do not use 3D everywhere. Use it strategically in the hero section and selected storytelling sections.

Optimize all 3D scenes for performance and mobile devices.

Provide reduced-motion alternatives using `prefers-reduced-motion`.

### Animation libraries

Consider:

- Framer Motion / Motion.
- GSAP and ScrollTrigger.
- Lenis for smooth scrolling.
- Three.js.
- React Three Fiber.
- Drei.

Choose the minimum set of libraries necessary. Avoid redundant dependencies.

Animations must remain smooth, accessible, and responsive.

---

# 3. TECHNOLOGY STACK

Build the application using a modern, maintainable, production-ready architecture.

Preferred stack:

### Frontend

- Next.js (latest stable version compatible with the selected ecosystem).
- App Router.
- TypeScript with strict mode.
- React.
- Tailwind CSS.
- shadcn/ui where appropriate.
- Framer Motion / Motion.
- GSAP where needed.
- React Three Fiber for 3D scenes.
- Lucide icons.

### Backend

Prefer Next.js server-side architecture initially.

Use:

- Server Actions where appropriate.
- Route Handlers for APIs and webhooks.
- Server Components by default.
- Client Components only when interaction requires them.
- Zod for server-side input validation.

Keep business logic separate from UI components.

If a dedicated backend service becomes necessary, explain the architectural reason before introducing it.

### Database

Use PostgreSQL hosted on Neon.

Requirements:

- Neon PostgreSQL.
- Drizzle ORM preferred, or Prisma if there is a strong architectural reason.
- Proper relational database design.
- Database migrations.
- Indexes.
- Foreign keys.
- Appropriate constraints.
- Transaction handling.

Keep the application compatible with affordable/free-tier infrastructure where practical.

### Authentication

Use Better Auth.

Implement:

- Secure login.
- Logout.
- Session management.
- Password hashing.
- Email verification.
- Password reset.
- Role-based access control.
- Secure cookie configuration.
- Protected routes.
- Admin authorization.

Do not implement authentication from scratch.

### File storage

Use Cloudflare R2 for:

- Course images.
- Blog images.
- News images.
- Gallery images.
- Brand assets.
- Other uploaded content.

Use signed upload URLs where appropriate.

Never expose R2 secret credentials to the browser.

Validate file types, sizes, and content before accepting uploads.

### Email

Use Resend initially.

Required email functionality:

- Contact inquiries.
- Appointment requests.
- Appointment confirmations.
- Admin notifications.
- Password reset.
- Email verification.
- Other transactional emails.

Design the email integration behind an abstraction/interface so Resend can later be replaced with:

- Amazon SES.
- Postmark.
- SendGrid.
- Another SMTP/email provider.

Do not tightly couple business logic to Resend.

Use reusable, professionally designed HTML email templates.

### Push notifications

Use OneSignal.

Keep the notification integration modular.

Support:

- Admin notifications for new inquiries.
- Admin notifications for appointment requests.
- Notifications for relevant website updates.
- Future student notifications if student accounts are introduced.

Never expose private OneSignal REST API keys in client-side code.

### Additional services

Prefer free or affordable services where appropriate.

Evaluate:

- Cloudflare Turnstile for bot protection.
- Upstash Redis for rate limiting if necessary.
- Sentry for error monitoring.
- Vercel Analytics or another lightweight analytics solution.
- Cloudflare CDN and DNS.

Do not introduce additional paid services without a clear justification.

Document the alternatives and their trade-offs.

---

# 4. PUBLIC WEBSITE — PAGES & FEATURES

Build a complete responsive public website.

## 4.1 Home page

The home page should create an immediate premium impression.

Suggested sections:

**Hero section**

- Large editorial headline.
- Powerful coffee-related visual.
- 3D coffee illustration or interactive coffee element.
- Short introduction to Coffee Corner.
- Primary CTA: Explore Courses.
- Secondary CTA: Book an Appointment.
- Smooth animated entrance.

**Introduction**

- Introduce Coffee Corner as a professional cafe and barista training school.
- Highlight the training philosophy.
- Use attractive photography.

**Courses preview**

- Display featured training courses.
- Course images.
- Course descriptions.
- Duration.
- CTA to view course details.

**Why Coffee Corner**

- Professional instructors.
- Practical training.
- Industry-relevant curriculum.
- Hands-on experience.
- Professional development.

**Training experience**

- Show practical learning environments.
- Coffee preparation.
- Espresso extraction.
- Latte art.
- Barista equipment.

**Statistics**

- Number of students trained.
- Courses offered.
- Training experience.
- Other verified achievements.

Do not invent statistics. Make these editable through the admin dashboard.

**Student testimonials**

- Beautiful editorial testimonial layout.
- Student photographs where available.
- Names and testimonials managed by admin.

**Gallery**

- Training sessions.
- Coffee preparation.
- Students.
- Facilities.
- Events.

**News and blogs preview**

**Final CTA**

- Encourage visitors to enroll or make an inquiry.

**Footer**

- Logo.
- Navigation.
- Contact information.
- Social media links.
- Location.
- Copyright.
- Privacy policy.
- Terms and conditions.

## 4.2 About Us

Include:

- Company introduction.
- Mission and vision.
- Training philosophy.
- History.
- Instructors.
- Facilities.
- Why choose Coffee Corner.

All content should be manageable through the CMS.

## 4.3 Courses / Training Programs

Build a dynamic course listing system.

Each course should support:

- Course title.
- Slug.
- Short description.
- Full description.
- Cover image.
- Course gallery.
- Course duration.
- Course level.
- Curriculum.
- Learning outcomes.
- Requirements.
- Training schedule.
- Course status.
- Featured status.
- Enrollment inquiry CTA.

Create individual SEO-friendly course detail pages.

Do not hardcode course content.

## 4.4 Gallery

Create an attractive image gallery.

Features:

- Categories.
- Image filtering.
- Lightbox.
- Responsive masonry or editorial grid.
- Lazy loading.
- Optimized images.

Admin must be able to upload, edit, categorize, and delete images.

## 4.5 Contact Us

Include:

- Contact form.
- Phone.
- Email.
- Address.
- Google Maps integration.
- Social media links.
- Business hours.

### Inquiry-to-email workflow

When a visitor submits an inquiry:

1. Validate all submitted information on the server.
2. Store the inquiry in PostgreSQL.
3. Send an email notification to the configured admin email using Resend.
4. Send an acknowledgement email to the visitor.
5. Notify the admin dashboard.
6. Trigger an optional OneSignal admin notification.
7. Record submission status and timestamps.

Inquiry fields:

- Full name.
- Email.
- Phone.
- Subject.
- Interested course.
- Message.
- Consent to privacy policy.

Implement spam protection and rate limiting.

The email recipient must be configurable from admin settings.

## 4.6 Appointment Booking

Build a proper appointment request and management system.

Public appointment form:

- Full name.
- Email.
- Phone.
- Appointment type.
- Preferred date.
- Preferred time.
- Message.
- Preferred contact method.

Appointment types should be manageable from admin.

### Appointment workflow

1. Visitor submits appointment request.
2. Server validates the request.
3. Request is saved to PostgreSQL.
4. Admin receives email notification.
5. Visitor receives acknowledgement.
6. Admin can approve, reject, or reschedule.
7. Visitor receives an email when the status changes.
8. Admin can add internal notes.

Appointment statuses:

- Pending.
- Confirmed.
- Rescheduled.
- Completed.
- Cancelled.
- Rejected.

Implement availability management so the admin can define:

- Available days.
- Working hours.
- Appointment duration.
- Blocked dates.
- Holidays.
- Maximum bookings per time slot.

Prevent double bookings using proper database-level transactional checks.

Do not automatically mark a request as confirmed unless the configured booking workflow explicitly allows it.

Consider future Google Calendar integration, but do not make it a mandatory dependency for the initial release.

## 4.7 News

Build a dynamic news and announcements section.

Features:

- News listing.
- Individual news detail pages.
- Featured news.
- Categories.
- Cover images.
- Publication dates.
- Draft/published status.
- SEO metadata.

## 4.8 Blogs

Build a professional blogging system.

Features:

- Blog listing.
- Individual blog pages.
- Rich text content.
- Featured images.
- Author information.
- Categories.
- Tags.
- Related articles.
- Reading time.
- SEO metadata.
- Social sharing.
- Draft and scheduled publishing.

Use a suitable rich text editor such as Tiptap.

Ensure content is sanitized before rendering to prevent XSS.

---

# 5. ADMIN DASHBOARD & CONTENT MANAGEMENT SYSTEM

This is a critical requirement.

The website must have a secure and comprehensive admin dashboard.

The admin should be able to manage almost all public-facing website content without modifying source code.

Create a separate, professional dashboard UI.

Suggested route:

`/admin`

### Dashboard overview

Display:

- Total inquiries.
- Pending inquiries.
- Total appointments.
- Upcoming appointments.
- Recent inquiries.
- Recent appointment requests.
- Published blogs.
- Published news.
- Recent activity.

### Content management

Admin should be able to:

1. Manage homepage sections.
2. Edit website text and headings.
3. Upload and replace images.
4. Manage courses.
5. Manage course categories.
6. Manage instructors.
7. Manage testimonials.
8. Manage gallery images.
9. Manage news.
10. Manage blogs.
11. Manage contact information.
12. Manage social media links.
13. Manage SEO metadata.
14. Manage footer content.
15. Manage website settings.

### Inquiry management

- View inquiries.
- Search and filter.
- View complete details.
- Change inquiry status.
- Add internal notes.
- Delete or archive inquiries.
- Export inquiries to CSV.
- Track inquiry history.

### Appointment management

- Calendar view.
- List view.
- Search and filter.
- Approve or reject appointments.
- Reschedule.
- Cancel.
- Mark completed.
- Internal notes.
- View appointment history.

### User and role management

Implement RBAC.

Suggested roles:

**Super Admin**

- Full system access.
- Manage users and permissions.
- Manage all website content.
- Manage settings.

**Admin**

- Manage website content.
- Manage inquiries.
- Manage appointments.
- Manage courses and publications.

**Editor**

- Manage blogs, news, gallery, and other assigned content.
- Cannot access sensitive system settings.
- Cannot manage administrator accounts.

Use granular permissions rather than relying exclusively on frontend role checks.

Every sensitive operation must be authorized on the server.

### Website settings

Create a settings section for:

- Website name.
- Logo.
- Contact information.
- Admin notification email.
- Social media links.
- Business hours.
- SEO defaults.
- Email settings.
- Notification settings.
- Appointment settings.

---

# 6. DATABASE DESIGN

Design a normalized PostgreSQL database.

Consider the following entities:

- users
- sessions
- accounts
- verifications
- roles
- permissions
- role_permissions
- user_roles
- courses
- course_categories
- instructors
- testimonials
- gallery_images
- gallery_categories
- inquiries
- inquiry_notes
- appointments
- appointment_types
- appointment_availability
- appointment_blocked_dates
- blogs
- blog_categories
- blog_tags
- blog_post_tags
- news
- website_settings
- media_assets
- notifications
- activity_logs

Adjust the schema according to Better Auth's requirements.

Requirements:

- Proper foreign keys.
- Unique constraints.
- Indexes.
- Created and updated timestamps.
- Soft deletion where appropriate.
- Appropriate cascading rules.
- Transaction-safe appointment operations.
- Audit history for important administrative actions.

Do not overengineer the schema.

Document the database relationships and important design decisions.

---

# 7. SECURITY — HIGHEST PRIORITY

Security must be treated as a core architectural requirement, not something added at the end.

Follow security best practices.

### Authentication and sessions

- Use Better Auth.
- Secure session cookies.
- HttpOnly cookies.
- Secure cookies in production.
- Appropriate SameSite policy.
- Session expiration and revocation.
- Strong password hashing through the authentication provider.
- Email verification.
- Secure password recovery.
- Protection against brute-force attacks.

### Authorization

- Enforce RBAC server-side.
- Verify permissions in every sensitive server action and API endpoint.
- Never trust role information supplied by the client.
- Prevent privilege escalation.
- Protect all admin routes and operations.

### API security

- Validate all input with Zod.
- Sanitize rich-text content.
- Prevent SQL injection through parameterized ORM queries.
- Protect against XSS.
- Implement CSRF protection where applicable.
- Implement rate limiting.
- Validate uploaded files.
- Protect against unauthorized data access.
- Use safe error responses without exposing internal details.

### Infrastructure security

- Keep all secrets in environment variables.
- Never commit `.env` files.
- Create `.env.example` containing placeholders only.
- Use separate development and production credentials.
- Restrict database access.
- Use least-privilege credentials.
- Protect Cloudflare R2 access.
- Verify webhook signatures.
- Restrict CORS where applicable.
- Apply security headers.
- Implement Content Security Policy carefully.
- Avoid leaking private information through logs.

### Data privacy

- Collect only necessary information.
- Implement consent handling.
- Provide privacy policy.
- Provide data retention guidance.
- Restrict access to inquiries and appointments.
- Avoid exposing personal information through public APIs.

### Audit logging

Track sensitive operations such as:

- Admin login.
- Failed login attempts.
- Content changes.
- User and role changes.
- Appointment status changes.
- Inquiry updates.
- System setting changes.

Do not store passwords, authentication tokens, or sensitive credentials in logs.

### Security testing

Include:

- Authentication tests.
- Authorization tests.
- RBAC tests.
- Input validation tests.
- API security tests.
- File upload validation tests.
- Rate-limit tests.
- Appointment concurrency tests.

Use OWASP recommendations as a security reference.

---

# 8. SEO, PERFORMANCE & ACCESSIBILITY

### SEO

- Server-rendered public pages.
- Dynamic metadata.
- Open Graph.
- Twitter cards.
- XML sitemap.
- robots.txt.
- Canonical URLs.
- Structured data where appropriate.
- Semantic HTML.
- SEO-friendly URLs.

### Performance

- Next.js image optimization.
- Lazy loading.
- Dynamic imports.
- Code splitting.
- Optimized fonts.
- Efficient database queries.
- Caching where appropriate.
- Optimized 3D assets.
- Avoid unnecessary client-side rendering.

Target excellent Core Web Vitals.

### Accessibility

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Proper labels.
- Screen-reader-friendly forms.
- Sufficient contrast.
- Accessible modals.
- Reduced-motion support.

The website must work beautifully on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Mobile responsiveness is mandatory, not optional.

---

# 9. PROJECT ARCHITECTURE & CODE QUALITY

Build a clean, modular, scalable codebase.

Suggested organization:

- `src/app` — App Router pages and layouts.
- `src/components` — Reusable UI components.
- `src/components/ui` — UI primitives.
- `src/features` — Feature-based modules.
- `src/lib` — Shared utilities.
- `src/server` — Server-side services.
- `src/db` — Database schema and configuration.
- `src/auth` — Authentication configuration.
- `src/emails` — Email templates.
- `src/types` — Shared TypeScript types.
- `src/hooks` — Reusable React hooks.
- `public` — Static assets.
- `drizzle` — Database migrations, if using Drizzle.

Adjust the architecture where a better structure is justified.

### Code quality rules

- Strict TypeScript.
- Avoid `any`.
- Reusable components.
- Clear separation of concerns.
- Avoid giant components.
- Avoid duplicated business logic.
- Consistent naming conventions.
- Proper loading states.
- Proper error handling.
- Empty states.
- Form validation.
- Toast notifications.
- Skeleton loaders where appropriate.

Do not build fake functionality or buttons that do nothing.

All interactive components must have working functionality.

---

# 10. DEPLOYMENT & DOCUMENTATION

This requirement is mandatory.

Create a comprehensive Markdown document at the project root:

`DEPLOYMENT.md`

It must document the complete process of setting up, configuring, deploying, maintaining, and troubleshooting the application.

The documentation must be detailed enough that another developer can deploy the application from scratch without needing to ask questions.

Include the following sections:

## A. Project overview

- Application architecture.
- Technology stack.
- Service dependencies.
- System requirements.

## B. Local development setup

- Prerequisites.
- Node.js version.
- Package manager.
- Clone repository.
- Install dependencies.
- Configure environment variables.
- Start development server.
- Access admin dashboard.

## C. Environment variables

Document every required environment variable.

Include examples for:

- Database URL.
- Better Auth secret.
- Better Auth base URL.
- Resend API key.
- Resend sender email.
- Admin notification email.
- Cloudflare R2 account ID.
- R2 access key.
- R2 secret key.
- R2 bucket name.
- R2 endpoint.
- Public media URL.
- OneSignal application ID.
- OneSignal REST API key.
- Turnstile keys.
- Sentry configuration, if used.

Explain which variables are public and which must remain server-only.

Never put actual secrets in documentation.

## D. Neon PostgreSQL setup

- Create Neon project.
- Create database.
- Configure connection string.
- Configure connection pooling if appropriate.
- Run migrations.
- Seed initial data.
- Backup and restore guidance.

## E. Better Auth setup

- Configuration.
- Secret generation.
- Allowed origins.
- Email verification.
- Password recovery.
- Admin account creation.
- Role configuration.

## F. Cloudflare R2 setup

- Create R2 bucket.
- Generate API credentials.
- Configure bucket access.
- Configure CORS.
- Configure public media delivery.
- Configure signed uploads.
- Test upload and retrieval.

## G. Resend setup

- Create account.
- Configure API key.
- Verify sending domain.
- Configure SPF, DKIM, and DMARC.
- Configure sender identity.
- Test email delivery.
- Troubleshoot delivery failures.

## H. OneSignal setup

- Create application.
- Configure website integration.
- Configure service worker.
- Configure notification credentials.
- Test notifications.

## I. Production deployment

Prefer Vercel for the Next.js application.

Document:

- Create Vercel project.
- Connect GitHub.
- Configure build settings.
- Configure environment variables.
- Deploy production.
- Configure custom domain.
- Configure DNS.
- Enable HTTPS.
- Configure production database.
- Configure production email.
- Configure production storage.
- Configure production authentication URLs.

Also explain how to deploy using the Vercel CLI.

## J. Database migrations in production

- Migration workflow.
- Safe deployment sequence.
- Backup before risky migrations.
- Rollback considerations.

## K. Admin setup

- Initial super-admin creation.
- Role assignment.
- Admin access.
- Password recovery.

## L. Security checklist

A production-readiness checklist covering:

- Secrets.
- Database.
- Authentication.
- Authorization.
- File storage.
- Email.
- Rate limiting.
- Security headers.
- Backups.
- Monitoring.

## M. Maintenance

- Updating dependencies.
- Database backups.
- Monitoring.
- Log inspection.
- Error handling.
- Security updates.

## N. Troubleshooting

Include common issues and solutions for:

- Database connection failures.
- Authentication errors.
- Email delivery failures.
- R2 upload failures.
- OneSignal integration.
- Build errors.
- Deployment errors.
- Environment variable issues.
- Domain and DNS configuration.

## O. Cost and free-tier considerations

Explain:

- Which services have free tiers.
- Potential limitations.
- What happens when free-tier limits are reached.
- Affordable alternatives.
- Which services may incur charges.

Also create:

- `README.md` — Project introduction and quick start.
- `.env.example` — Environment variable template without real secrets.
- `SECURITY.md` — Security practices and vulnerability reporting guidance.
- `ARCHITECTURE.md` — System architecture and key technical decisions.

Keep documentation updated as implementation progresses. Do not create documentation containing commands or features that do not actually exist in the codebase.

---

# 11. ADMIN UI DESIGN

The admin dashboard must have its own consistent visual language.

It should be professional, clean, and efficient.

Suggested layout:

- Sidebar navigation.
- Top navigation.
- Breadcrumbs.
- Dashboard overview.
- Data tables.
- Search and filtering.
- Pagination.
- Calendar.
- Modal dialogs.
- Form pages.
- Image management interface.

Maintain Coffee Corner branding, but prioritize administrative usability over decorative animation.

Avoid excessive animation inside the admin panel.

---

# 12. IMPLEMENTATION WORKFLOW

Do not start by generating the entire application in one unstructured code dump.

Follow a disciplined development workflow.

### Phase 1: Discovery and planning

1. Inspect the available project directory.
2. Inspect the Claude Design Skill.
3. Review the branding PDF.
4. Identify available logo assets.
5. Define website sitemap.
6. Define user journeys.
7. Define design system.
8. Define architecture.
9. Define database schema.
10. Define authentication and authorization strategy.

Create a development plan before implementation.

### Phase 2: Design implementation

1. Build design tokens.
2. Establish typography.
3. Create color system.
4. Create reusable UI primitives.
5. Build responsive navigation.
6. Build footer.
7. Build homepage sections.
8. Implement animation system.
9. Implement 3D elements.
10. Verify mobile and desktop layouts.

### Phase 3: Backend and infrastructure

1. Configure Neon.
2. Configure ORM.
3. Create database schema.
4. Implement Better Auth.
5. Implement RBAC.
6. Implement R2 storage.
7. Implement Resend.
8. Implement OneSignal.
9. Implement validation and rate limiting.

### Phase 4: Public functionality

Implement:

- Courses.
- Contact and inquiries.
- Appointment booking.
- News.
- Blogs.
- Gallery.
- About.
- Website settings.

### Phase 5: Admin dashboard

Implement all CRUD operations, content management, inquiry management, appointment management, role management, and system settings.

### Phase 6: Security and testing

- Test authentication.
- Test authorization.
- Test all forms.
- Test email delivery.
- Test uploads.
- Test appointment workflows.
- Test concurrency.
- Test mobile responsiveness.
- Test accessibility.
- Test SEO.
- Test production build.

### Phase 7: Deployment and documentation

- Prepare production configuration.
- Create and verify all documentation.
- Deploy to Vercel.
- Configure external services.
- Verify production functionality.
- Complete the production checklist.

---

# 13. IMPORTANT DEVELOPMENT RULES

1. Build a real working application, not just a frontend prototype.
2. Do not hardcode dynamic content.
3. Do not use mock data as a substitute for implemented backend functionality.
4. Do not leave non-functional buttons or placeholder actions.
5. Do not expose private credentials.
6. Do not trust frontend authorization.
7. Do not compromise security for convenience.
8. Do not introduce unnecessary dependencies.
9. Do not sacrifice usability for visual effects.
10. Do not distort the official Coffee Corner branding.
11. Do not invent business information, course details, statistics, or testimonials.
12. Make all editable website content manageable through the admin dashboard.
13. Keep the architecture extensible for future student registration, course enrollment, payment processing, and student portals.
14. Ensure the application can be deployed and maintained by another developer using the documentation.

If a required business detail is unavailable, create an editable setting or use a clearly identified placeholder.

Do not invent real business information.

---

# 14. FINAL EXPECTED DELIVERABLES

At completion, provide:

1. Fully functional Coffee Corner public website.
2. Responsive premium design.
3. Smooth animations and selected 3D interactions.
4. Complete admin dashboard.
5. Better Auth authentication.
6. Secure RBAC.
7. Neon PostgreSQL integration.
8. Cloudflare R2 file storage.
9. Resend email integration.
10. OneSignal integration.
11. Working inquiry-to-email functionality.
12. Appointment booking and management.
13. News management.
14. Blog management.
15. Course management.
16. Gallery management.
17. Website settings management.
18. SEO implementation.
19. Security tests.
20. Production-ready configuration.
21. `README.md`.
22. `DEPLOYMENT.md`.
23. `ARCHITECTURE.md`.
24. `SECURITY.md`.
25. `.env.example`.

### Final quality standard

The finished website should look and feel like a premium international barista academy, with the sophistication of a high-end specialty coffee brand and the usability of a modern educational platform.

The design should be distinctive enough that visitors immediately recognize Coffee Corner as a professional coffee education brand.

The backend must be secure, maintainable, and ready for real-world use.

**Start by inspecting the Design Skill and the supplied branding PDF. Present the proposed design direction, sitemap, architecture, and implementation plan before proceeding with the full implementation. Then continue implementing phase by phase, verifying each phase before moving to the next.**
