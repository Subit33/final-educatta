// src/components/auth/Register.js (Replaced Multi-Selects with Text Inputs)
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import EducattaLogo from '../layout/EducattaLogo';
import '../styles/Register.css';

const TEACHER_STEPS = [
  { title: 'Basic Info', subtitle: 'Personal details' },
  { title: 'Teaching', subtitle: 'Expertise & tutoring' },
  { title: 'Work', subtitle: 'Current employment' },
  { title: 'Study', subtitle: 'University details' },
  { title: 'Profile', subtitle: 'Availability & summary' }
];

const TEACHING_SUBJECTS = [
  'Maths',
  'English',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
];

const AVAILABLE_DAYS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

const Register = () => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    role: searchParams.get('role') || 'student',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    phone_number: '',
    home_address: '',
    high_school_id: '',
    // Teacher specific fields
    qualification: '',
    atar_score: '',
    academic_awards: '',
    teaching_subjects: [], // Still an array for submission
    tutoring_experience: false,
    tutoring_details: '',
    currently_working: false,
    current_job: '',
    current_job_duration: '',
    current_job_hours: '',
    currently_studying: false,
    university_course: '',
    study_mode: '',
    study_year: '',
    description: '',
    how_hear_about_us: '',
    available_days: [], // Still an array for submission
    max_hours: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [highSchools, setHighSchools] = useState([]);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const [teacherStep, setTeacherStep] = useState(0);
  const [isFocused, setIsFocused] = useState({
    email: false,
    password: false,
    confirmPassword: false,
    first_name: false,
    last_name: false,
    date_of_birth: false,
    gender: false,
    phone_number: false,
    home_address: false,
    high_school_id: false,
    qualification: false,
    atar_score: false,
    academic_awards: false,
    teaching_subjects: false,
    tutoring_experience: false,
    tutoring_details: false,
    currently_working: false,
    current_job: false,
    current_job_duration: false,
    current_job_hours: false,
    currently_studying: false,
    university_course: false,
    study_mode: false,
    study_year: false,
    description: false,
    how_hear_about_us: false,
    available_days: false,
    max_hours: false
  });

  const { register, logout } = useAuth();
  const { siteName } = useSiteSettings();
  const navigate = useNavigate();

  // Refs for animations (address suggestions only now)
  const addressInputRef = useRef(null);
  const addressSuggestionsRef = useRef(null);

  // Update role when URL parameter changes
  useEffect(() => {
    const role = searchParams.get('role');
    if (role && (role === 'student' || role === 'teacher')) {
      setFormData(prev => ({ ...prev, role }));
    }
  }, [searchParams]);

  // If no role is specified, redirect to role selection
  useEffect(() => {
    if (!searchParams.get('role')) {
      navigate('/register-choice');
    }
  }, [navigate, searchParams]);

  useEffect(() => {
    if (formData.role === 'teacher') {
      setTeacherStep(0);
    }
  }, [formData.role]);

  useEffect(() => {
    setError('');
  }, [teacherStep]);

  // Fetch high schools on component mount
  useEffect(() => {
    // In a real app, you'd fetch this from your API
    // For now, we'll use a hardcoded list
    const mockHighSchools = [
      { id: 1, name: 'Applecross Senior High School' },
      { id: 2, name: 'Aquinas College' },
      { id: 3, name: 'Ballajura Community College' },
      { id: 4, name: 'Balcatta Senior High School' },
      { id: 5, name: 'Banksia Senior High School' },
      { id: 6, name: 'Bateman Senior College' },
      { id: 7, name: 'Belmont City College' },
      { id: 8, name: 'Bertram Secondary College' },
      { id: 9, name: 'Cannington Community College' },
      { id: 10, name: 'Carine Senior High School' },
      { id: 11, name: 'Cecil Andrews Senior High School' },
      { id: 12, name: 'Churchlands Senior High School' },
      { id: 13, name: 'City Beach Senior High School' },
      { id: 14, name: 'Collier Primary School' },
      { id: 15, name: 'Comet Bay Primary School' },
      { id: 16, name: 'Coolbellup Community School' },
      { id: 17, name: 'Cottesloe Primary School' },
      { id: 18, name: 'Dianella Secondary College' },
      { id: 19, name: 'East Victoria Park Primary School' },
      { id: 20, name: 'Embleton Primary School' },
      { id: 21, name: 'Floreat Park Primary School' },
      { id: 22, name: 'Girrawheen Senior High School' },
      { id: 23, name: 'Greenwood Senior High School' },
      { id: 24, name: 'Hampton Park Primary School' },
      { id: 25, name: 'Helena Valley Primary School' },
      { id: 26, name: 'Highgate Primary School' },
      { id: 27, name: 'Inglewood Primary School' },
      { id: 28, name: 'John Curtin College of the Arts' },
      { id: 29, name: 'Kent Street Senior High School' },
      { id: 30, name: 'Kewdale Primary School' },
      { id: 31, name: 'Lake Gwelup Primary School' },
      { id: 32, name: 'Leeming Senior High School' },
      { id: 33, name: 'Lynwood Senior High School' },
      { id: 34, name: 'Majella Primary School' },
      { id: 35, name: 'Mercy College' },
      { id: 36, name: 'Mirrabooka Senior High School' },
      { id: 37, name: 'Morley Senior High School' },
      { id: 38, name: 'Mount Lawley Senior High School' },
      { id: 39, name: 'Nedlands Primary School' },
      { id: 40, name: 'North Beach Primary School' },
      { id: 41, name: 'Ocean Reef Senior High School' },
      { id: 42, name: 'Padbury Primary School' },
      { id: 43, name: 'Palmyra Primary School' },
      { id: 44, name: 'Parkerville Primary School' },
      { id: 45, name: 'Perth Modern School' },
      { id: 46, name: 'Rossmoyne Senior High School' },
      { id: 47, name: 'Scarborough Senior High School' },
      { id: 48, name: 'Shenton College' },
      { id: 49, name: 'South Perth Primary School' },
      { id: 50, name: 'Subiaco Primary School' },
      { id: 51, name: 'Wanneroo Senior High School' },
      { id: 52, name: 'Warwick Senior High School' },
      { id: 53, name: 'Westminster Junior Primary School' },
      { id: 54, name: 'Woodlands Primary School' },
      { id: 55, name: 'Other' }
    ];
    setHighSchools(mockHighSchools);
  }, []);

  // Handle address search with Google Places API
  const handleAddressChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, home_address: value });
    if (value.length > 3) {
      // In a real implementation, you'd use Google Places API
      // For demo purposes, we'll simulate it
      const mockSuggestions = [
        '123 Main St, Perth WA 6000',
        '456 Wellington St, West Perth WA 6005',
        '789 Hay St, Subiaco WA 6008',
        '321 Canning Hwy, Cannington WA 6107'
      ].filter(address =>
        address.toLowerCase().includes(value.toLowerCase())
      );
      setAddressSuggestions(mockSuggestions);
      setShowAddressSuggestions(true);
    } else {
      setShowAddressSuggestions(false);
    }
  };

  const handleAddressSelect = (address) => {
    setFormData({ ...formData, home_address: address });
    setShowAddressSuggestions(false);
  };

  // Close address suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (addressSuggestionsRef.current && !addressSuggestionsRef.current.contains(event.target)) {
        setShowAddressSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      // Handle checkbox fields
      if (name === 'teaching_subjects') {
        // Handle teaching_subjects checkbox array - This is now handled by the text input change
        // No action needed here for the text input version
      } else if (name === 'available_days') {
        // Handle available_days checkbox array - This is now handled by the text input change
        // No action needed here for the text input version
      } else if (name === 'max_hours') {
        // Handle max_hours as a simple input field
        setFormData({ ...formData, max_hours: value });
      } else {
        // Handle other checkbox fields
        setFormData({ ...formData, [name]: checked });
      }
    } else {
      // Handle text/select fields
      if (name === 'teaching_subjects' || name === 'available_days') {
        // Split comma-separated input into an array, trim whitespace, and filter out empty strings
        const values = value.split(',').map(item => item.trim()).filter(item => item !== '');
        setFormData({ ...formData, [name]: values });
      } else {
        setFormData({ ...formData, [name]: value });
      }
    }
    // Set focus state for animation
    if (isFocused[name] !== true) {
      setIsFocused(prev => ({ ...prev, [name]: true }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    // Reset focus state after a delay to allow for click events
    setTimeout(() => {
      setIsFocused(prev => ({ ...prev, [name]: false }));
    }, 200);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isTeacher) {
      return;
    }

    await submitRegistration();
  };

  const submitRegistration = async () => {
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    const result = await register(formData);
    if (result.success) {
      logout({ silent: true });
      toast.success(
        isTeacher
          ? 'Teacher account created successfully. You can now sign in.'
          : 'Student account created successfully. You can now sign in.',
        { duration: 3200 }
      );
      navigate('/login');
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  const handleTeacherCreateAccount = async () => {
    const stepError = validateTeacherStep(teacherStep);
    if (stepError) {
      setError(stepError);
      return;
    }

    await submitRegistration();
  };

  const handleFormKeyDown = (e) => {
    if (!isTeacher || e.key !== 'Enter') {
      return;
    }

    const targetTag = String(e.target?.tagName || '').toUpperCase();
    if (targetTag === 'TEXTAREA') {
      return;
    }

    e.preventDefault();
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const isStudent = formData.role === 'student';
  const isTeacher = formData.role === 'teacher';

  const validateTeacherStep = (step = teacherStep) => {
    if (step === 0) {
      if (!formData.phone_number.trim() || !formData.date_of_birth || !formData.gender) {
        return 'Please complete phone number, date of birth, and gender to continue.';
      }
    }

    if (step === 1) {
      if (formData.teaching_subjects.length === 0) {
        return 'Please add at least one teaching subject.';
      }
      if (formData.tutoring_experience && !formData.tutoring_details.trim()) {
        return 'Please add your tutoring details.';
      }
    }

    if (step === 2 && formData.currently_working) {
      if (!formData.current_job.trim() || !String(formData.current_job_hours).trim()) {
        return 'Please add your current job and weekly hours.';
      }
    }

    if (step === 3 && formData.currently_studying) {
      if (!formData.university_course.trim() || !formData.study_mode || !String(formData.study_year).trim()) {
        return 'Please complete your university course, study mode, and current year.';
      }
    }

    if (step === 4) {
      if (!formData.description.trim() || formData.available_days.length === 0 || !String(formData.max_hours).trim()) {
        return 'Please complete your profile description, available days, and max tutoring hours.';
      }
    }

    return '';
  };

  const handleTeacherNext = () => {
    const stepError = validateTeacherStep(teacherStep);
    if (stepError) {
      setError(stepError);
      return;
    }

    setError('');
    setTeacherStep((prev) => Math.min(prev + 1, TEACHER_STEPS.length - 1));
  };

  const handleTeacherBack = () => {
    setError('');
    setTeacherStep((prev) => Math.max(prev - 1, 0));
  };

  const handleDayToggle = (day) => {
    setFormData(prev => {
      const days = prev.available_days.includes(day)
        ? prev.available_days.filter(d => d !== day)
        : [...prev.available_days, day];
      return { ...prev, available_days: days };
    });
  };

  const isTeacherLastStep = teacherStep === TEACHER_STEPS.length - 1;
  const isTeacherStepComplete = !validateTeacherStep(teacherStep);

  return (
    <div className="register-container">
      {/* Decorative orbs */}
      <div className="orb orb-1"></div>
      <div className="orb orb-2"></div>
      <div className="orb orb-3"></div>
      <div className="register-grid-pattern"></div>

      <div className="register-shell">
        <div className="register-showcase">
          <div className="showcase-badge">{isStudent ? 'Student onboarding' : 'Educator onboarding'}</div>
          <div className="showcase-brand">
            <EducattaLogo size="large" />
          </div>
          <h1>{isStudent ? 'Start your learning journey with confidence' : 'Teach, mentor, and grow with a modern tutoring platform'}</h1>
          <p>
            {isStudent
              ? 'Create your account to access interviews, course support, milestones, and a guided academic experience.'
              : 'Create your educator profile to showcase your strengths, manage tutoring workflows, and connect with students.'}
          </p>

          <div className="showcase-points">
            <div className="showcase-point">
              <span className="point-title">Fast onboarding</span>
              <span className="point-text">A smoother registration flow with role-specific details.</span>
            </div>
            <div className="showcase-point">
              <span className="point-title">Smart experience</span>
              <span className="point-text">Built for modern workflows, progress tracking, and clarity.</span>
            </div>
            <div className="showcase-point">
              <span className="point-title">Ready to grow</span>
              <span className="point-text">Join a platform designed around results, support, and momentum.</span>
            </div>
          </div>

          <div className="showcase-footer-links">
            <Link to="/register-choice">Choose a different path</Link>
            <Link to="/login">Already have an account?</Link>
          </div>
        </div>

        <div className="register-card">
          <div className="register-header">
            <div className="logo">
              <EducattaLogo />
            </div>
            <div className="auth-badge">{isStudent ? 'Student account' : 'Educator account'}</div>
            <h1 className="auth-title">Create Account</h1>
            <p>Fill in your details to create your {siteName} account.</p>
          </div>

          <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="register-form">
          {error && (
            <div className="error-message">
              <i className="fas fa-exclamation-circle"></i>
              {error}
            </div>
          )}

          {isTeacher && (
            <div className="teacher-steps">
              <div className="step-indicator">
                {TEACHER_STEPS.map((step, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && (
                      <div className={`step-connector${idx <= teacherStep ? ' completed' : ''}`} />
                    )}
                    <div className={`step-bubble${idx < teacherStep ? ' completed' : ''}${idx === teacherStep ? ' active' : ''}`}>
                      <div className="step-bubble-circle">
                        {idx < teacherStep ? <i className="fas fa-check" /> : idx + 1}
                      </div>
                      <span className="step-label">{step.title}</span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {(isStudent || teacherStep === 0) && (
            <>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="first_name">First Name</label>
              <div className={`input-container ${isFocused.first_name ? 'focused' : ''}`}>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  className="form-input"
                  value={formData.first_name}
                  onChange={handleChange}
                  onFocus={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder="First name"
                />
                <div className="input-icon">
                  <i className="fas fa-user"></i>
                </div>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="last_name">Last Name</label>
              <div className={`input-container ${isFocused.last_name ? 'focused' : ''}`}>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  className="form-input"
                  value={formData.last_name}
                  onChange={handleChange}
                  onFocus={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder="Last name"
                />
                <div className="input-icon">
                  <i className="fas fa-user"></i>
                </div>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className={`input-container ${isFocused.email ? 'focused' : ''}`}>
              <input
                type="email"
                id="email"
                name="email"
                className="form-input"
                value={formData.email}
                onChange={handleChange}
                onFocus={handleChange}
                onBlur={handleBlur}
                required
                placeholder="your.email@example.com"
              />
              <div className="input-icon">
                <i className="fas fa-envelope"></i>
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className={`input-container ${isFocused.password ? 'focused' : ''}`}>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  className="form-input"
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder="Create a password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={togglePasswordVisibility}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                </button>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className={`input-container ${isFocused.confirmPassword ? 'focused' : ''}`}>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirmPassword"
                  name="confirmPassword"
                  className="form-input"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onFocus={handleChange}
                  onBlur={handleBlur}
                  required
                  placeholder="Confirm password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={toggleConfirmPasswordVisibility}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  <i className={`fas ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                </button>
              </div>
            </div>
          </div>
            </>
          )}

          {isStudent && (
            <>
              <div className="form-group">
                <label htmlFor="date_of_birth">Date of Birth</label>
                <div className={`input-container ${isFocused.date_of_birth ? 'focused' : ''}`}>
                  <input
                    type="date"
                    id="date_of_birth"
                    name="date_of_birth"
                    className="form-input"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    onFocus={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  <div className="input-icon">
                    <i className="fas fa-calendar"></i>
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="gender">Gender</label>
                  <div className={`input-container ${isFocused.gender ? 'focused' : ''}`}>
                    <select
                      id="gender"
                      name="gender"
                      className="form-input"
                      value={formData.gender}
                      onChange={handleChange}
                      onFocus={handleChange}
                      onBlur={handleBlur}
                      required
                    >
                      <option value="">Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="year_level">Year Level</label>
                  <div className={`input-container ${isFocused.year_level ? 'focused' : ''}`}>
                    <select
                      id="year_level"
                      name="year_level"
                      className="form-input"
                      value={formData.year_level}
                      onChange={handleChange}
                      onFocus={handleChange}
                      onBlur={handleBlur}
                      required
                    >
                      <option value="">Year Level</option>
                      <option value="10">Year 10</option>
                      <option value="11">Year 11</option>
                      <option value="12">Year 12</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="home_address">Home Address</label>
                <div className={`input-container ${isFocused.home_address ? 'focused' : ''}`} ref={addressInputRef}>
                  <input
                    type="text"
                    id="home_address"
                    name="home_address"
                    className="form-input"
                    value={formData.home_address}
                    onChange={handleAddressChange}
                    onFocus={handleChange}
                    onBlur={handleBlur}
                    required
                    placeholder="Enter your home address"
                  />
                  <div className="input-icon">
                    <i className="fas fa-map-marker-alt"></i>
                  </div>
                </div>
                {showAddressSuggestions && (
                  <div className="address-suggestions" ref={addressSuggestionsRef}>
                    {addressSuggestions.map((address, index) => (
                      <div
                        key={index}
                        className="address-suggestion"
                        onClick={() => handleAddressSelect(address)}
                      >
                        {address}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="high_school_id">High School</label>
                <div className={`input-container ${isFocused.high_school_id ? 'focused' : ''}`}>
                  <select
                    id="high_school_id"
                    name="high_school_id"
                    className="form-input"
                    value={formData.high_school_id}
                    onChange={handleChange}
                    onFocus={handleChange}
                    onBlur={handleBlur}
                    required
                  >
                    <option value="">Select High School</option>
                    {highSchools.map(school => (
                      <option key={school.id} value={school.id}>
                        {school.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {isTeacher && (
            <>
              {teacherStep === 0 && (
                <>
                  <div className="form-group">
                    <label htmlFor="phone_number">Phone Number</label>
                    <div className={`input-container ${isFocused.phone_number ? 'focused' : ''}`}>
                      <input
                        type="tel"
                        id="phone_number"
                        name="phone_number"
                        className="form-input"
                        value={formData.phone_number}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                        required
                        placeholder="Enter your phone number"
                      />
                      <div className="input-icon">
                        <i className="fas fa-phone"></i>
                      </div>
                    </div>
                  </div>

                  <div className="form-row compact-personal-row">
                    <div className="form-group">
                      <label htmlFor="date_of_birth">Date of Birth</label>
                      <div className={`input-container ${isFocused.date_of_birth ? 'focused' : ''}`}>
                        <input
                          type="date"
                          id="date_of_birth"
                          name="date_of_birth"
                          className="form-input"
                          value={formData.date_of_birth}
                          onChange={handleChange}
                          onFocus={handleChange}
                          onBlur={handleBlur}
                          required
                        />
                        <div className="input-icon">
                          <i className="fas fa-calendar"></i>
                        </div>
                      </div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="gender">Gender</label>
                      <div className={`input-container ${isFocused.gender ? 'focused' : ''}`}>
                        <select
                          id="gender"
                          name="gender"
                          className="form-input"
                          value={formData.gender}
                          onChange={handleChange}
                          onFocus={handleChange}
                          onBlur={handleBlur}
                          required
                        >
                          <option value="">Gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {teacherStep === 1 && (
                <>
                  <div className="form-group">
                    <label htmlFor="qualification">Qualification</label>
                    <div className={`input-container ${isFocused.qualification ? 'focused' : ''}`}>
                      <input
                        type="text"
                        id="qualification"
                        name="qualification"
                        className="form-input"
                        value={formData.qualification}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter your qualification"
                      />
                      <div className="input-icon">
                        <i className="fas fa-certificate"></i>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="atar_score">ATAR Score</label>
                    <div className={`input-container ${isFocused.atar_score ? 'focused' : ''}`}>
                      <input
                        type="text"
                        id="atar_score"
                        name="atar_score"
                        className="form-input"
                        value={formData.atar_score}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                        placeholder="N/A if you did not receive an ATAR score"
                      />
                      <div className="input-icon">
                        <i className="fas fa-chart-line"></i>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="academic_awards">Academic Awards</label>
                    <div className={`input-container ${isFocused.academic_awards ? 'focused' : ''}`}>
                      <textarea
                        id="academic_awards"
                        name="academic_awards"
                        className="form-input"
                        value={formData.academic_awards}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                        placeholder="E.g., DUX, Distinction, Subject Awards"
                        rows="3"
                      />
                      <div className="input-icon textarea-icon">
                        <i className="fas fa-award"></i>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>What subjects would you like to teach?</label>
                    <div className="checkbox-grid">
                      {TEACHING_SUBJECTS.map(subject => (
                        <label
                          key={subject}
                          className={`checkbox-option${formData.teaching_subjects.includes(subject) ? ' selected' : ''}`}
                        >
                          <input
                            type="checkbox"
                            value={subject}
                            checked={formData.teaching_subjects.includes(subject)}
                            onChange={(e) => {
                              const { value, checked } = e.target;
                              setFormData(prev => ({
                                ...prev,
                                teaching_subjects: checked
                                  ? [...prev.teaching_subjects, value]
                                  : prev.teaching_subjects.filter(s => s !== value)
                              }));
                            }}
                          />
                          <span>{subject}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="tutoring_experience">Any tutoring experience?</label>
                    <div className={`input-container ${isFocused.tutoring_experience ? 'focused' : ''}`}>
                      <div className="radio-group">
                        <label className="radio-label">
                          <input
                            type="radio"
                            name="tutoring_experience"
                            value="yes"
                            checked={formData.tutoring_experience === true}
                            onChange={() => setFormData({ ...formData, tutoring_experience: true })}
                          />
                          <span>Yes</span>
                        </label>
                        <label className="radio-label">
                          <input
                            type="radio"
                            name="tutoring_experience"
                            value="no"
                            checked={formData.tutoring_experience === false}
                            onChange={() => setFormData({ ...formData, tutoring_experience: false })}
                          />
                          <span>No</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {formData.tutoring_experience && (
                    <div className="form-group">
                      <label htmlFor="tutoring_details">If so, please detail.</label>
                      <div className={`input-container ${isFocused.tutoring_details ? 'focused' : ''}`}>
                        <textarea
                          id="tutoring_details"
                          name="tutoring_details"
                          className="form-input"
                          value={formData.tutoring_details}
                          onChange={handleChange}
                          onFocus={handleChange}
                          onBlur={handleBlur}
                          placeholder="Describe your tutoring experience"
                          rows="3"
                        />
                        <div className="input-icon textarea-icon">
                          <i className="fas fa-pen"></i>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {teacherStep === 2 && (
                <>
                  <div className="form-group">
                    <label htmlFor="currently_working">Are you currently working elsewhere?</label>
                    <div className={`input-container ${isFocused.currently_working ? 'focused' : ''}`}>
                      <div className="radio-group">
                        <label className="radio-label">
                          <input
                            type="radio"
                            name="currently_working"
                            value="yes"
                            checked={formData.currently_working === true}
                            onChange={() => setFormData({ ...formData, currently_working: true })}
                          />
                          <span>Yes</span>
                        </label>
                        <label className="radio-label">
                          <input
                            type="radio"
                            name="currently_working"
                            value="no"
                            checked={formData.currently_working === false}
                            onChange={() => setFormData({ ...formData, currently_working: false })}
                          />
                          <span>No</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {formData.currently_working && (
                    <>
                      <div className="form-group">
                        <label htmlFor="current_job">If so, what job?</label>
                        <div className={`input-container ${isFocused.current_job ? 'focused' : ''}`}>
                          <input
                            type="text"
                            id="current_job"
                            name="current_job"
                            className="form-input"
                            value={formData.current_job}
                            onChange={handleChange}
                            onFocus={handleChange}
                            onBlur={handleBlur}
                            placeholder="Enter your job title"
                          />
                          <div className="input-icon">
                            <i className="fas fa-briefcase"></i>
                          </div>
                        </div>
                      </div>
                      <div className="form-row aligned-work-row">
                        <div className="form-group">
                          <label htmlFor="current_job_duration">How long have you been there?</label>
                          <div className={`input-container ${isFocused.current_job_duration ? 'focused' : ''}`}>
                            <input
                              type="text"
                              id="current_job_duration"
                              name="current_job_duration"
                              className="form-input"
                              value={formData.current_job_duration}
                              onChange={handleChange}
                              onFocus={handleChange}
                              onBlur={handleBlur}
                              placeholder="e.g., 2 years"
                            />
                            <div className="input-icon">
                              <i className="fas fa-clock"></i>
                            </div>
                          </div>
                        </div>
                        <div className="form-group">
                          <label htmlFor="current_job_hours">How many hours are you working a week?</label>
                          <div className={`input-container ${isFocused.current_job_hours ? 'focused' : ''}`}>
                            <input
                              type="number"
                              id="current_job_hours"
                              name="current_job_hours"
                              className="form-input"
                              value={formData.current_job_hours}
                              onChange={handleChange}
                              onFocus={handleChange}
                              onBlur={handleBlur}
                              placeholder="e.g., 20"
                              min="0"
                            />
                            <div className="input-icon">
                              <i className="fas fa-business-time"></i>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {teacherStep === 3 && (
                <>
                  <div className="form-group">
                    <label htmlFor="currently_studying">Are you currently studying at university?</label>
                    <div className={`input-container ${isFocused.currently_studying ? 'focused' : ''}`}>
                      <div className="radio-group">
                        <label className="radio-label">
                          <input
                            type="radio"
                            name="currently_studying"
                            value="yes"
                            checked={formData.currently_studying === true}
                            onChange={() => setFormData({ ...formData, currently_studying: true })}
                          />
                          <span>Yes</span>
                        </label>
                        <label className="radio-label">
                          <input
                            type="radio"
                            name="currently_studying"
                            value="no"
                            checked={formData.currently_studying === false}
                            onChange={() => setFormData({ ...formData, currently_studying: false })}
                          />
                          <span>No</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {formData.currently_studying && (
                    <>
                      <div className="form-group">
                        <label htmlFor="university_course">If so, what course?</label>
                        <div className={`input-container ${isFocused.university_course ? 'focused' : ''}`}>
                          <input
                            type="text"
                            id="university_course"
                            name="university_course"
                            className="form-input"
                            value={formData.university_course}
                            onChange={handleChange}
                            onFocus={handleChange}
                            onBlur={handleBlur}
                            placeholder="Enter your course"
                          />
                          <div className="input-icon">
                            <i className="fas fa-graduation-cap"></i>
                          </div>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="study_mode">Full time or part time?</label>
                          <div className={`input-container ${isFocused.study_mode ? 'focused' : ''}`}>
                            <select
                              id="study_mode"
                              name="study_mode"
                              className="form-input"
                              value={formData.study_mode}
                              onChange={handleChange}
                              onFocus={handleChange}
                              onBlur={handleBlur}
                            >
                              <option value="">Select</option>
                              <option value="full-time">Full time</option>
                              <option value="part-time">Part time</option>
                            </select>
                            <div className="input-icon">
                              <i className="fas fa-user-clock"></i>
                            </div>
                          </div>
                        </div>
                        <div className="form-group">
                          <label htmlFor="study_year">What year are you currently in?</label>
                          <div className={`input-container ${isFocused.study_year ? 'focused' : ''}`}>
                            <input
                              type="number"
                              id="study_year"
                              name="study_year"
                              className="form-input"
                              value={formData.study_year}
                              onChange={handleChange}
                              onFocus={handleChange}
                              onBlur={handleBlur}
                              placeholder="e.g., 2"
                              min="1"
                            />
                            <div className="input-icon">
                              <i className="fas fa-calendar-alt"></i>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {teacherStep === 4 && (
                <>
                  <div className="form-group">
                    <label htmlFor="description">Write a short description as to why we should choose you to be a tutor with us.</label>
                    <div className={`input-container ${isFocused.description ? 'focused' : ''}`}>
                      <textarea
                        id="description"
                        name="description"
                        className="form-input"
                        value={formData.description}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                        placeholder="Tell us why you'd be a great tutor"
                        rows="4"
                      />
                      <div className="input-icon textarea-icon">
                        <i className="fas fa-pen"></i>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="how_hear_about_us">How did you hear about us?</label>
                    <div className={`input-container ${isFocused.how_hear_about_us ? 'focused' : ''}`}>
                      <select
                        id="how_hear_about_us"
                        name="how_hear_about_us"
                        className="form-input"
                        value={formData.how_hear_about_us}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                      >
                        <option value="">Select an option</option>
                        <option value="social_media">Social Media</option>
                        <option value="friend">Friend or Colleague</option>
                        <option value="search_engine">Search Engine</option>
                        <option value="advertisement">Advertisement</option>
                        <option value="other">Other</option>
                      </select>
                      <div className="input-icon">
                        <i className="fas fa-info-circle"></i>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Available days to tutor</label>
                    <div className="day-picker">
                      {AVAILABLE_DAYS.map(day => (
                        <button
                          key={day}
                          type="button"
                          className={`day-pill${formData.available_days.includes(day) ? ' selected' : ''}`}
                          onClick={() => handleDayToggle(day)}
                        >
                          {day.slice(0, 3).toUpperCase()}
                        </button>
                      ))}
                    </div>
                    {formData.available_days.length > 0 && (
                      <p className="day-picker-summary">
                        {formData.available_days.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="max_hours">Maximum capacity of hours tutoring</label>
                    <div className={`input-container ${isFocused.max_hours ? 'focused' : ''}`}>
                      <input
                        type="number"
                        id="max_hours"
                        name="max_hours"
                        className="form-input"
                        value={formData.max_hours}
                        onChange={handleChange}
                        onFocus={handleChange}
                        onBlur={handleBlur}
                        placeholder="We strongly recommend that you select at least 10 hours"
                        min="0"
                      />
                      <div className="input-icon">
                        <i className="fas fa-clock"></i>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          <div className="form-group">
            {isTeacher ? (
              <div className="teacher-step-actions">
                {teacherStep > 0 && (
                  <button type="button" className="register-button secondary" onClick={handleTeacherBack}>
                    Back
                  </button>
                )}
                {!isTeacherLastStep ? (
                  <button type="button" className="register-button" onClick={handleTeacherNext} disabled={!isTeacherStepComplete}>
                    {teacherStep === TEACHER_STEPS.length - 2 ? 'Continue To Final Step' : 'Next Step'}
                  </button>
                ) : (
                  <button type="button" className="register-button" onClick={handleTeacherCreateAccount} disabled={loading || !isTeacherStepComplete}>
                    {loading ? (
                      <>
                        <i className="fas fa-spinner fa-spin"></i>
                        Creating Account...
                      </>
                    ) : (
                      'Create Teacher Account'
                    )}
                  </button>
                )}
              </div>
            ) : (
              <button type="submit" className="register-button" disabled={loading}>
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Creating Account...
                  </>
                ) : (
                  'Create Student Account'
                )}
              </button>
            )}
            {isTeacher && !isTeacherStepComplete && (
              <p className="step-action-hint">
                {isTeacherLastStep
                  ? 'Complete your profile description, available days, and max tutoring hours to enable Create Teacher Account.'
                  : 'Complete the current step to continue.'}
              </p>
            )}
          </div>
          </form>

          <div className="auth-links">
            <p>Already have an account? <Link to="/login">Sign in</Link></p>
            <p>Want a different role? <Link to="/register-choice">Change role</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
