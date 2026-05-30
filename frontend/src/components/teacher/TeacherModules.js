import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/TeacherModules.css';

export const PAGE_ICONS = {
  'Tutor Training Introduction': 'fa-solid fa-compass-drafting',
  'About Educatta': 'fa-solid fa-building-columns',
  'Child Safety Practices': 'fa-solid fa-shield-heart',
  'Tutor Community': 'fa-solid fa-people-group',
  'Uniform Policy': 'fa-solid fa-shirt',
  'Your Earnings': 'fa-solid fa-wallet',
  'Student Retention': 'fa-solid fa-handshake-angle',
  'Acquiring Students': 'fa-solid fa-user-plus',
  'Teaching Strategies': 'fa-solid fa-chess-knight',
  'Personal Teaching': 'fa-solid fa-user-pen',
  'Fun Teaching': 'fa-solid fa-wand-magic-sparkles',
  'Teaching In The Zone': 'fa-solid fa-bullseye',
  'Class Resources': 'fa-solid fa-box-open',
  'Class Structure': 'fa-solid fa-layer-group',
  'Teaching A Group': 'fa-solid fa-users-rectangle',
  'Managing Misbehaviour and Disengagement': 'fa-solid fa-arrows-turn-to-dots',
  'First Timers': 'fa-solid fa-seedling',
  'Teacher Profile': 'fa-solid fa-id-badge',
  'Submitting your official documents': 'fa-solid fa-file-signature',
  'The End': 'fa-solid fa-flag-checkered'
};

export const MODULE_SECTIONS = [
  {
    title: 'Getting Started',
    description: 'The foundations every Educatta tutor should understand before starting.',
    icon: 'fa-solid fa-rocket',
    accent: 'sea',
    pages: [
      {
        title: 'Tutor Training Introduction',
        paragraphs: [
          'Welcome to the Educatta training modules. This space is designed to help you understand how we teach, communicate, and create a consistent student experience.',
          'These modules are reading-based. Work through them in order so you understand the expectations, standards, and culture before moving into the next onboarding stage.'
        ],
        highlights: [
          'Read each page carefully before moving on.',
          'Think about how each principle applies to your own teaching style.',
          'Use the modules as your reference point once you begin tutoring.'
        ]
      },
      {
        title: 'About Educatta',
        paragraphs: [
          'Educatta exists to provide high-quality tutoring that is structured, engaging, and student-centred. We aim to support academic results while also building confidence and consistency.',
          'Families trust us not only for outcomes, but for professionalism, safety, and care. Every tutor represents that standard in every interaction.'
        ],
        highlights: [
          'We value quality, clarity, and reliability.',
          'Tutoring should feel personal, thoughtful, and well-prepared.',
          'Student progress and parent confidence matter equally.'
        ]
      },
      {
        title: 'Child Safety Practices',
        paragraphs: [
          'Child safety is non-negotiable. Tutors must maintain professional boundaries, communicate appropriately, and follow all Educatta safeguarding expectations.',
          'Always act in a way that protects students physically, emotionally, and socially. If something feels unclear or concerning, escalate it immediately.'
        ],
        highlights: [
          'Keep all interactions professional and appropriate.',
          'Follow Educatta processes for communication and reporting.',
          'Never ignore a concern related to student wellbeing.'
        ]
      },
      {
        title: 'Tutor Community',
        paragraphs: [
          'Tutors are part of a wider Educatta team, not isolated contractors. Collaboration, responsiveness, and professionalism help build a strong internal culture.',
          'Support other tutors, communicate respectfully, and contribute to a positive team environment that reflects well on the business.'
        ],
        highlights: [
          'Respond to team communication in a timely way.',
          'Share ideas and learn from other tutors.',
          'Represent the brand well in all internal and external interactions.'
        ]
      },
      {
        title: 'Uniform Policy',
        paragraphs: [
          'Presentation matters. Tutors should arrive looking neat, professional, and aligned with the Educatta standard for in-person sessions and events.',
          'If a branded item or dress expectation is provided, it should be followed consistently so students and families receive a polished experience.'
        ],
        highlights: [
          'Dress cleanly and professionally.',
          'Follow any specific Educatta uniform guidance when provided.',
          'Appearance should build trust and confidence.'
        ]
      },
      {
        title: 'Your Earnings',
        paragraphs: [
          'Understand how your tutoring work translates into earnings. Reliability, professionalism, student retention, and strong communication all contribute to long-term value.',
          'Approach your role as a professional service. The better your delivery and consistency, the stronger your tutoring pipeline becomes.'
        ],
        highlights: [
          'Be clear on your responsibilities and standards.',
          'Professionalism supports long-term earning opportunities.',
          'Consistency matters just as much as teaching quality.'
        ]
      },
      {
        title: 'Student Retention',
        paragraphs: [
          'Retention is built through trust, clear progress, and a positive student experience. Families stay when they can see value and consistency over time.',
          'Retaining a student is not about pressure. It is about delivering structured lessons, building rapport, and making progress visible.'
        ],
        highlights: [
          'Be reliable, prepared, and communicative.',
          'Help students feel progress from session to session.',
          'A strong experience creates ongoing trust.'
        ]
      },
      {
        title: 'Acquiring Students',
        paragraphs: [
          'Student acquisition begins with credibility. Strong teaching, professional conduct, and positive family experiences all contribute to referrals and growth.',
          'Every tutoring interaction can influence future opportunities. Focus on quality delivery and strong follow-through.'
        ],
        highlights: [
          'Professionalism shapes reputation.',
          'Good results and communication encourage referrals.',
          'Consistency supports sustainable student growth.'
        ]
      }
    ]
  },
  {
    title: 'Teaching The Educatta Way',
    description: 'The principles behind how tutoring should feel and function inside Educatta.',
    icon: 'fa-solid fa-lightbulb',
    accent: 'sky',
    pages: [
      {
        title: 'Teaching Strategies',
        paragraphs: [
          'Great tutoring combines structure with responsiveness. Have a clear direction for each session, but adapt based on what the student actually needs in the moment.',
          'Use explanation, guided practice, feedback, and repetition thoughtfully rather than rushing through content.'
        ],
        highlights: [
          'Plan for structure, then adjust with intention.',
          'Break down difficult concepts clearly.',
          'Use feedback throughout the lesson, not only at the end.'
        ]
      },
      {
        title: 'Personal Teaching',
        paragraphs: [
          'No two learners are the same. Educatta teaching should feel personal, attentive, and tailored to the student in front of you.',
          'Listen carefully, observe learning behaviours, and adapt your approach so students feel understood rather than processed.'
        ],
        highlights: [
          'Adjust pacing and explanation style to the student.',
          'Build rapport without losing professionalism.',
          'Make the student feel seen and supported.'
        ]
      },
      {
        title: 'Fun Teaching',
        paragraphs: [
          'Effective lessons do not need to feel dry. Students engage more deeply when sessions are energetic, well-paced, and enjoyable.',
          'Fun does not mean unstructured. It means creating interest, momentum, and a positive emotional experience while still meeting clear academic goals.'
        ],
        highlights: [
          'Keep energy high and lessons engaging.',
          'Use examples, interaction, and variety.',
          'Balance enjoyment with academic focus.'
        ]
      },
      {
        title: 'Teaching In The Zone',
        paragraphs: [
          'Students learn best when the lesson difficulty is in the right zone: not too easy, not too overwhelming. This requires active observation from the tutor.',
          'Aim for productive challenge. Students should feel stretched, but still capable of succeeding with support.'
        ],
        highlights: [
          'Notice when a student is disengaged or overloaded.',
          'Adjust difficulty in real time.',
          'Keep students challenged without losing confidence.'
        ]
      },
      {
        title: 'Class Resources',
        paragraphs: [
          'Resources should support your teaching, not replace it. Select materials that are purposeful, clear, and matched to the student or group objective.',
          'The best tutors know when to use worksheets, examples, visuals, or discussion to reinforce learning.'
        ],
        highlights: [
          'Choose resources intentionally.',
          'Do not overload students with unnecessary material.',
          'Use resources to improve clarity and flow.'
        ]
      },
      {
        title: 'Class Structure',
        paragraphs: [
          'A strong session usually includes a warm start, focused teaching, guided application, and a clear close. Structure creates calm and confidence for both the tutor and the learner.',
          'Students benefit when sessions feel purposeful from beginning to end.'
        ],
        highlights: [
          'Open with direction and purpose.',
          'Teach, practise, and review with intention.',
          'Finish with clarity on what was learned.'
        ]
      },
      {
        title: 'Teaching A Group',
        paragraphs: [
          'Group tutoring requires balance. You need to keep the group moving while still making individuals feel included and supported.',
          'Clear expectations, smooth transitions, and active participation are especially important when working with multiple students.'
        ],
        highlights: [
          'Manage pace across different learners.',
          'Create chances for everyone to contribute.',
          'Keep the group focused and moving.'
        ]
      },
      {
        title: 'Managing Misbehaviour and Disengagement',
        paragraphs: [
          'Misbehaviour and disengagement should be handled calmly and professionally. Your goal is to reset the learning environment, not escalate the situation.',
          'Use clear expectations, confident tone, and redirection before frustration takes over. Escalate concerns when needed.'
        ],
        highlights: [
          'Stay calm, clear, and consistent.',
          'Redirect behaviour early.',
          'Report ongoing concerns through proper channels.'
        ]
      },
      {
        title: 'First Timers',
        paragraphs: [
          'A student’s first session sets the tone for everything that follows. It should feel welcoming, organised, and confidence-building.',
          'Use the first lesson to understand the student, establish rapport, explain how sessions will work, and create momentum for future progress.'
        ],
        highlights: [
          'Create comfort and clarity in session one.',
          'Set expectations early.',
          'Leave the student feeling positive about returning.'
        ]
      }
    ]
  },
  {
    title: 'Official Documents',
    description: 'The final preparation steps before the operational onboarding stage continues.',
    icon: 'fa-solid fa-folder-open',
    accent: 'amber',
    pages: [
      {
        title: 'Teacher Profile',
        paragraphs: [
          'Your teacher profile should present you clearly and professionally. It helps families and the internal team understand your strengths, experience, and suitability.',
          'Accuracy matters. Make sure your profile reflects your real teaching areas, availability, and background.'
        ],
        highlights: [
          'Keep profile details clear and professional.',
          'Review your listed subjects and experience carefully.',
          'Your profile should build confidence and trust.'
        ]
      },
      {
        title: 'Submitting your official documents',
        paragraphs: [
          'Official documents are a required part of onboarding and verification. Submit them accurately and promptly so the process can continue without delays.',
          'If a document is unclear, expired, or incomplete, it may hold up your progression. Check everything before uploading.'
        ],
        highlights: [
          'Submit complete and valid documentation.',
          'Double-check file quality and accuracy.',
          'Prompt submission keeps onboarding moving.'
        ]
      }
    ]
  },
  {
    title: 'Finish Line',
    description: 'Wrap up the reading stage and move into the next onboarding step.',
    icon: 'fa-solid fa-trophy',
    accent: 'rose',
    pages: [
      {
        title: 'The End',
        paragraphs: [
          'You have now completed the Educatta module reading flow. At this point, you should have a clear understanding of how we teach, communicate, and operate.',
          'The next stage is your module quiz. You need 85% or higher to unlock milestones. Use the button below when you are ready.'
        ],
        highlights: [
          'You now understand the Educatta teaching approach.',
          'You are ready to complete the module quiz.',
          'You can revisit these modules later if needed.'
        ]
      }
    ]
  }
];

const getModulesStorageKey = (userId) => `teacherModulesCompleted:${userId || 'unknown'}`;
const getModulesProgressKey = (userId) => `teacherModulesProgress:${userId || 'unknown'}`;
const getModulesUnlockedKey = (userId) => `teacherModulesUnlocked:${userId || 'unknown'}`;
const getTeacherModuleQuizPassedStorageKey = (userId) => `teacherModuleQuizPassed:${userId || 'unknown'}`;
const REQUIRED_PAGE_SECONDS = 1;
const DEFAULT_MODULE_VIDEO_URL = 'https://www.w3schools.com/html/mov_bbb.mp4';
const DEFAULT_WARNING_RULES = [
  'Pass mark: You must score 85% or above.',
  'Attempt limit: You have a maximum of 3 attempts.',
  'If all attempts are failed: Your application is permanently denied and your account is locked.'
];

const TeacherModules = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [moduleSections, setModuleSections] = useState(MODULE_SECTIONS);
  const [requiredPageSeconds, setRequiredPageSeconds] = useState(REQUIRED_PAGE_SECONDS);
  const [defaultModuleVideoUrl, setDefaultModuleVideoUrl] = useState(DEFAULT_MODULE_VIDEO_URL);
  const [quizPassMark, setQuizPassMark] = useState(85);
  const [quizMaxAttempts, setQuizMaxAttempts] = useState(3);
  const [warningContent, setWarningContent] = useState({
    title: 'Before you begin',
    lead: 'The module quiz decides whether your onboarding can continue.',
    note: 'Take your time with each page. Every quiz question is based on the content in these modules.',
    rules: DEFAULT_WARNING_RULES
  });
  const videoRef = useRef(null);
  const maxVideoTimeRef = useRef(0);

  useEffect(() => {
    const fetchOnboardingSettings = async () => {
      try {
        const response = await api.get('/settings/onboarding');
        const onboarding = response.data?.onboarding || {};

        const timerSeconds = Number(onboarding.module_timer_seconds);
        if (Number.isFinite(timerSeconds) && timerSeconds > 0) {
          setRequiredPageSeconds(Math.round(timerSeconds));
        }

        const fallbackVideo = String(onboarding.module_default_video_url || '').trim();
        if (fallbackVideo) {
          setDefaultModuleVideoUrl(fallbackVideo);
        }

        const configuredPassMark = Number(onboarding.quiz_pass_mark);
        if (Number.isFinite(configuredPassMark) && configuredPassMark > 0) {
          setQuizPassMark(Math.round(configuredPassMark));
        }

        const configuredMaxAttempts = Number(onboarding.quiz_max_attempts);
        if (Number.isFinite(configuredMaxAttempts) && configuredMaxAttempts > 0) {
          setQuizMaxAttempts(Math.round(configuredMaxAttempts));
        }

        const warningRulesRaw = String(onboarding.module_warning_rules_json || '').trim();
        let warningRules = DEFAULT_WARNING_RULES;

        if (warningRulesRaw) {
          try {
            const parsedRules = JSON.parse(warningRulesRaw);
            if (Array.isArray(parsedRules)) {
              const safeRules = parsedRules.map((rule) => String(rule || '').trim()).filter(Boolean);
              if (safeRules.length > 0) {
                warningRules = safeRules;
              }
            }
          } catch (_error) {
            // Keep default warning rules when custom JSON is invalid.
          }
        }

        setWarningContent({
          title: String(onboarding.module_warning_title || '').trim() || 'Before you begin',
          lead: String(onboarding.module_warning_lead || '').trim() || 'The module quiz decides whether your onboarding can continue.',
          note: String(onboarding.module_warning_note || '').trim() || 'Take your time with each page. Every quiz question is based on the content in these modules.',
          rules: warningRules
        });

        const sectionsRaw = String(onboarding.modules_sections_json || '').trim();
        if (sectionsRaw) {
          try {
            const parsedSections = JSON.parse(sectionsRaw);
            if (Array.isArray(parsedSections) && parsedSections.length > 0) {
              setModuleSections(parsedSections);
            }
          } catch (_error) {
            // Keep built-in modules when custom JSON is invalid.
          }
        }
      } catch (error) {
        console.warn('Unable to load onboarding settings, using defaults:', error?.message || error);
      }
    };

    fetchOnboardingSettings();
  }, []);

  const pages = useMemo(() => {
    let position = 0;
    const safeSections = Array.isArray(moduleSections) ? moduleSections : MODULE_SECTIONS;

    return safeSections.flatMap((section) => {
      const safePages = Array.isArray(section?.pages) ? section.pages : [];

      return safePages.map((page) => {
        position += 1;
        return {
          ...page,
          title: String(page?.title || 'Untitled Module Page'),
          paragraphs: Array.isArray(page?.paragraphs) ? page.paragraphs : [],
          highlights: Array.isArray(page?.highlights) ? page.highlights : [],
          videoUrl: page?.videoUrl || defaultModuleVideoUrl,
          sectionTitle: String(section?.title || 'General'),
          sectionDescription: String(section?.description || ''),
          sectionIcon: section?.icon || 'fa-solid fa-book-open',
          sectionAccent: section?.accent || 'sky',
          pageIcon: PAGE_ICONS[page?.title] || section?.icon || 'fa-solid fa-book-open',
          position
        };
      });
    });
  }, [moduleSections, defaultModuleVideoUrl]);

  const [maxUnlockedIndex, setMaxUnlockedIndex] = useState(() => {
    const rawUnlocked = Number(localStorage.getItem(getModulesUnlockedKey(user?.id)));
    const rawProgress = Number(localStorage.getItem(getModulesProgressKey(user?.id)));
    const unlockedFromStorage = Number.isInteger(rawUnlocked) ? rawUnlocked : 0;
    const unlockedFromProgress = Number.isInteger(rawProgress) ? rawProgress : 0;
    const safeUnlocked = Math.max(unlockedFromStorage, unlockedFromProgress, 0);

    return Math.min(safeUnlocked, pages.length - 1);
  });

  const [currentIndex, setCurrentIndex] = useState(() => {
    const pageParam = Number(searchParams.get('page'));
    const rawUnlocked = Number(localStorage.getItem(getModulesUnlockedKey(user?.id)));
    const rawProgress = Number(localStorage.getItem(getModulesProgressKey(user?.id)));
    const unlockedFromStorage = Number.isInteger(rawUnlocked) ? rawUnlocked : 0;
    const unlockedFromProgress = Number.isInteger(rawProgress) ? rawProgress : 0;
    const safeUnlocked = Math.min(Math.max(unlockedFromStorage, unlockedFromProgress, 0), pages.length - 1);

    if (Number.isInteger(pageParam) && pageParam >= 0 && pageParam < pages.length) {
      return Math.min(pageParam, safeUnlocked);
    }

    const storedIndex = Number(localStorage.getItem(getModulesProgressKey(user?.id)));
    if (Number.isInteger(storedIndex) && storedIndex >= 0 && storedIndex < pages.length) {
      return Math.min(storedIndex, safeUnlocked);
    }

    return 0;
  });

  const [pageTimerRemaining, setPageTimerRemaining] = useState(requiredPageSeconds);
  const [videoWatchSeconds, setVideoWatchSeconds] = useState(0);

  // Refs so the searchParams effect can read current values without being
  // triggered by their changes (avoids stale-URL reset loop on navigation).
  const currentIndexRef = useRef(currentIndex);
  const maxUnlockedIndexRef = useRef(maxUnlockedIndex);
  currentIndexRef.current = currentIndex;
  maxUnlockedIndexRef.current = maxUnlockedIndex;

  useEffect(() => {
    localStorage.setItem(getModulesProgressKey(user?.id), String(currentIndex));
    setSearchParams({ page: String(currentIndex) }, { replace: true });
  }, [currentIndex, user, setSearchParams]);

  useEffect(() => {
    localStorage.setItem(getModulesUnlockedKey(user?.id), String(maxUnlockedIndex));
  }, [maxUnlockedIndex, user]);

  // Only re-run when the URL actually changes. Read maxUnlockedIndex and
  // currentIndex through refs to avoid re-firing with a stale URL when those
  // state values change independently (which previously reset navigation).
  useEffect(() => {
    const pageParam = Number(searchParams.get('page'));

    if (!Number.isInteger(pageParam) || pageParam < 0 || pageParam >= pages.length) {
      return;
    }

    if (pageParam > maxUnlockedIndexRef.current) {
      setCurrentIndex(maxUnlockedIndexRef.current);
      setSearchParams({ page: String(maxUnlockedIndexRef.current) }, { replace: true });
      return;
    }

    if (pageParam !== currentIndexRef.current) {
      setCurrentIndex(pageParam);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, pages.length, setSearchParams]);

  useEffect(() => {
    if (currentIndex > maxUnlockedIndex) {
      setCurrentIndex(maxUnlockedIndex);
    }
  }, [currentIndex, maxUnlockedIndex]);

  useEffect(() => {
    setPageTimerRemaining(requiredPageSeconds);
    setVideoWatchSeconds(0);
    maxVideoTimeRef.current = 0;

    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.playbackRate = 1;
      videoRef.current.play().catch(() => {
        // Browser autoplay policies may block automatic play.
      });
    }
  }, [currentIndex, requiredPageSeconds]);

  useEffect(() => {
    if (pageTimerRemaining <= 0) {
      return;
    }

    const timerId = window.setInterval(() => {
      setPageTimerRemaining((remaining) => Math.max(0, remaining - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [pageTimerRemaining, currentIndex]);

  if (!pages.length) {
    return (
      <div className="teacher-modules">
        <div className="teacher-modules-header">
          <div>
            <span className="teacher-modules-eyebrow">Teacher onboarding modules</span>
            <h1>Modules are not available right now</h1>
            <p>The module configuration appears to be empty. Please contact an administrator.</p>
          </div>
          <button type="button" className="teacher-modules-logout" onClick={() => setShowLogoutModal(true)}>
            <i className="fa-solid fa-arrow-right-from-bracket" />
            Logout
          </button>
        </div>
      </div>
    );
  }

  const currentPage = pages[currentIndex];
  const isFirstPage = currentIndex === 0;
  const isLastPage = currentIndex === pages.length - 1;
  const progressPercent = Math.round(((currentIndex + 1) / pages.length) * 100);
  const isTimerComplete = pageTimerRemaining === 0;
  const isVideoComplete = videoWatchSeconds >= requiredPageSeconds;
  const canAdvance = isTimerComplete && isVideoComplete;

  const handlePrevious = () => {
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    if (!canAdvance) {
      return;
    }

    const nextIndex = Math.min(currentIndex + 1, pages.length - 1);
    setMaxUnlockedIndex((previousUnlocked) => Math.max(previousUnlocked, nextIndex));
    setCurrentIndex(nextIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishModules = () => {
    if (!canAdvance) {
      return;
    }

    localStorage.setItem(getModulesStorageKey(user?.id), 'true');
    localStorage.setItem(getTeacherModuleQuizPassedStorageKey(user?.id), 'false');
    localStorage.setItem(getModulesProgressKey(user?.id), String(pages.length - 1));
    localStorage.setItem(getModulesUnlockedKey(user?.id), String(pages.length - 1));
    navigate('/teacher/module-quiz');
  };

  const handleVideoSeeking = () => {
    if (!videoRef.current) {
      return;
    }

    if (videoRef.current.currentTime > maxVideoTimeRef.current + 0.5) {
      videoRef.current.currentTime = maxVideoTimeRef.current;
    }
  };

  const handleVideoTimeUpdate = () => {
    if (!videoRef.current) {
      return;
    }

    const currentTime = videoRef.current.currentTime;

    if (currentTime > maxVideoTimeRef.current) {
      maxVideoTimeRef.current = currentTime;
      setVideoWatchSeconds(Math.min(requiredPageSeconds, Math.floor(currentTime)));
    }
  };

  const handleVideoRateChange = () => {
    if (videoRef.current && videoRef.current.playbackRate !== 1) {
      videoRef.current.playbackRate = 1;
    }
  };

  const confirmLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      // Even if logout fails, force redirect to login
      navigate('/login', { replace: true });
    } finally {
      setShowLogoutModal(false);
    }
  };

  const currentSectionCount = pages.filter((page) => page.sectionTitle === currentPage.sectionTitle).length;
  const currentSectionPosition = pages
    .filter((page) => page.sectionTitle === currentPage.sectionTitle)
    .findIndex((page) => page.title === currentPage.title) + 1;

  const currentSection = moduleSections.find((section) => section.title === currentPage.sectionTitle);

  const nextPage = pages[currentIndex + 1] || null;

  return (
    <div className="teacher-modules">
      <div className="teacher-modules-header">
        <div>
          <span className="teacher-modules-eyebrow">Teacher onboarding modules</span>
          <h1>Read Through Your Modules</h1>
          <p>Work through each page carefully and in order. Once you finish, you will take a knowledge quiz — <strong>read everything</strong> before moving on.</p>
        </div>
        <button type="button" className="teacher-modules-logout" onClick={() => setShowLogoutModal(true)}>
          <i className="fa-solid fa-arrow-right-from-bracket" />
          Logout
        </button>
      </div>

      {isFirstPage && (
        <div className="teacher-modules-quiz-warning">
          <div className="teacher-modules-quiz-warning-main">
            <div className="teacher-modules-quiz-warning-icon">
              <i className="fa-solid fa-triangle-exclamation" />
            </div>
            <div className="teacher-modules-quiz-warning-body">
              <h3 className="teacher-modules-quiz-warning-title">{warningContent.title}</h3>
              <p className="teacher-modules-quiz-warning-lead">{warningContent.lead}</p>
              <ul className="teacher-modules-quiz-warning-rules">
                {warningContent.rules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
              <p className="teacher-modules-quiz-warning-note">{warningContent.note}</p>
            </div>
          </div>
          <div className="teacher-modules-quiz-warning-pills">
            <span className="teacher-modules-quiz-pill"><i className="fa-solid fa-bullseye" /> {quizPassMark}% required</span>
            <span className="teacher-modules-quiz-pill"><i className="fa-solid fa-rotate-left" /> {quizMaxAttempts} attempts only</span>
            <span className="teacher-modules-quiz-pill danger"><i className="fa-solid fa-ban" /> Locked after {quizMaxAttempts} fails</span>
          </div>
        </div>
      )}

      <div className="teacher-modules-overview-grid">
        <div className="teacher-modules-overview-card featured">
          <div className="teacher-modules-overview-icon-shell accent-sea">
            <i className={`${currentPage.pageIcon}`} />
          </div>
          <div>
            <span>Current focus</span>
            <strong>{currentPage.title}</strong>
            <p>{currentPage.sectionTitle} · Page {currentPage.position} of {pages.length}</p>
          </div>
        </div>

        <div className="teacher-modules-overview-card">
          <div className={`teacher-modules-overview-icon-shell accent-${currentPage.sectionAccent}`}>
            <i className={`${currentPage.sectionIcon}`} />
          </div>
          <div>
            <span>Section progress</span>
            <strong>{currentSectionPosition}/{currentSectionCount}</strong>
            <p>{currentPage.sectionTitle}</p>
          </div>
        </div>

        <div className="teacher-modules-overview-card">
          <div className="teacher-modules-overview-icon-shell accent-amber">
            <i className="fa-solid fa-chart-line" />
          </div>
          <div>
            <span>Overall journey</span>
            <strong>{progressPercent}%</strong>
            <p>{currentIndex + 1} of {pages.length} pages explored</p>
          </div>
        </div>

        <div className="teacher-modules-overview-card next-step">
          <div className="teacher-modules-overview-icon-shell accent-rose">
            <i className={nextPage ? nextPage.pageIcon : 'fa-solid fa-trophy'} />
          </div>
          <div>
            <span>Up next</span>
            <strong>{nextPage ? nextPage.title : 'Module Quiz'}</strong>
            <p>{nextPage ? nextPage.sectionTitle : 'You are at the finish line'}</p>
          </div>
        </div>
      </div>

      <div className="teacher-modules-layout">
        <section className={`teacher-modules-content-card accent-${currentPage.sectionAccent}`}>
          <div key={`${currentPage.sectionTitle}-${currentPage.title}`} className="teacher-modules-content-stage">
            <div className="teacher-modules-content-top">
              <div className="teacher-modules-heading-block">
                <span className="teacher-modules-badge">{currentPage.sectionTitle}</span>
                <div className="teacher-modules-title-row">
                  <span className={`teacher-modules-page-icon-inline accent-${currentPage.sectionAccent}`}>
                    <i className={currentPage.pageIcon} />
                  </span>
                  <div>
                    <span className="teacher-modules-kicker">Module Page</span>
                    <h2>{currentPage.title}</h2>
                  </div>
                </div>
                <p className="teacher-modules-subtitle">{currentPage.sectionDescription}</p>
                <p className="teacher-modules-section-caption">
                  {currentSection?.title} · Section {currentSectionPosition} of {currentSectionCount}
                </p>
              </div>
              <div className="teacher-modules-page-meta">
                <div className={`teacher-modules-page-icon accent-${currentPage.sectionAccent}`}>
                  <i className={currentPage.pageIcon} />
                </div>
                <span>Section {currentSectionPosition} / {currentSectionCount}</span>
                <strong>Page {currentPage.position}</strong>
              </div>
            </div>

            <div className="teacher-modules-story-intro">
              <div className={`teacher-modules-story-chip accent-${currentPage.sectionAccent}`}>
                <i className={currentSection?.icon} />
                <span>{currentSection?.title}</span>
              </div>
              <div className="teacher-modules-story-chip soft">
                <i className="fa-solid fa-book-open-reader" />
                <span>Reading module</span>
              </div>
              <div className="teacher-modules-story-chip soft">
                <i className="fa-solid fa-hourglass-half" />
                <span>{isTimerComplete ? 'Timer complete' : `${pageTimerRemaining}s remaining`}</span>
              </div>
            </div>

            <div className="teacher-modules-video-block">
              <div className="teacher-modules-video-head">
                <h3>Training Video (Required)</h3>
                <span>Watch at least {requiredPageSeconds} seconds. Skipping is disabled.</span>
              </div>
              <video
                ref={videoRef}
                className="teacher-modules-video"
                src={currentPage.videoUrl}
                controls
                controlsList="nodownload noplaybackrate"
                preload="metadata"
                onTimeUpdate={handleVideoTimeUpdate}
                onSeeking={handleVideoSeeking}
                onRateChange={handleVideoRateChange}
              />
              <div className="teacher-modules-video-progress">
                <span>Watched: {Math.min(requiredPageSeconds, videoWatchSeconds)}s / {requiredPageSeconds}s</span>
                <span>{isVideoComplete ? 'Video requirement complete' : 'Keep watching to unlock next page'}</span>
              </div>
            </div>

            <div className="teacher-modules-reading-block">
              {currentPage.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className={`teacher-modules-highlight-box accent-${currentPage.sectionAccent}`}>
              <h3>Key Takeaways</h3>
              <ul>
                {currentPage.highlights.map((item) => (
                  <li key={item}>
                    <i className="fa-solid fa-check" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="teacher-modules-footer">
              <button type="button" className="teacher-modules-nav secondary" onClick={handlePrevious} disabled={isFirstPage}>
                <i className="fa-solid fa-arrow-left" />
                <span>Previous Page</span>
              </button>

              {isLastPage ? (
                <button type="button" className="teacher-modules-nav" onClick={handleFinishModules} disabled={!canAdvance}>
                  <i className="fa-solid fa-flag-checkered" />
                  <span>Continue To Quiz</span>
                </button>
              ) : (
                <button type="button" className="teacher-modules-nav" onClick={handleNext} disabled={!canAdvance}>
                  <span>Next Page</span>
                  <i className="fa-solid fa-arrow-right" />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {showLogoutModal ? (
        <div className="teacher-modules-modal" onClick={() => setShowLogoutModal(false)}>
          <div className="teacher-modules-modal-card" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="teacher-modules-modal-close" onClick={() => setShowLogoutModal(false)} aria-label="Close logout modal">
              ×
            </button>
            <div className="teacher-modules-modal-badge">Teacher Portal</div>
            <h3>Leave the modules for now?</h3>
            <p>Your place in the reading flow will stay saved on this device. You can return and continue from the start or jump through the sections later.</p>
            <div className="teacher-modules-modal-actions">
              <button type="button" className="teacher-modules-nav secondary" onClick={() => setShowLogoutModal(false)}>
                Stay Here
              </button>
              <button type="button" className="teacher-modules-nav" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default TeacherModules;