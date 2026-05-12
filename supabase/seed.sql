-- ============================================================================
-- Seed data for the Sun* Kudos Live board
--
-- Idempotent — `INSERT … ON CONFLICT DO NOTHING` so `supabase db reset` can
-- replay safely. Authoritative lists (department names, hashtag taxonomy)
-- should be confirmed with Sun* admin before launch; the values below are
-- starter content.
-- ============================================================================


-- Departments (≈10 typical Sun* business units) ----------------------------

INSERT INTO public.departments (name, slug, display_order) VALUES
    ('Marketing',             'marketing',             10),
    ('Engineering',           'engineering',           20),
    ('Design',                'design',                30),
    ('Product',               'product',               40),
    ('Human Resources',       'human-resources',       50),
    ('Finance',               'finance',               60),
    ('Sales',                 'sales',                 70),
    ('Customer Success',      'customer-success',      80),
    ('Quality Assurance',     'quality-assurance',     90),
    ('Operations',            'operations',           100)
ON CONFLICT (slug) DO NOTHING;


-- Hashtags (starter taxonomy, ≈15 tags) ------------------------------------

INSERT INTO public.hashtags (name, slug) VALUES
    ('#Dedicated',          'dedicated'),
    ('#Inspiring',          'inspiring'),
    ('#IDOL GIỚI TRẺ',      'idol-gioi-tre'),
    ('#Creative',           'creative'),
    ('#TeamPlayer',         'team-player'),
    ('#Mentor',             'mentor'),
    ('#Innovator',          'innovator'),
    ('#ProblemSolver',      'problem-solver'),
    ('#GoTheExtraMile',     'go-the-extra-mile'),
    ('#Reliable',           'reliable'),
    ('#KindHearted',        'kind-hearted'),
    ('#FastLearner',        'fast-learner'),
    ('#GreatListener',      'great-listener'),
    ('#CustomerFirst',      'customer-first'),
    ('#RootFurther',        'root-further')
ON CONFLICT (slug) DO NOTHING;
