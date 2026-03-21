import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import '../../styles/CompleteProfile.css';

const INITIAL_FORM_DATA = {
  date_of_birth: '',
  gender: '',
  home_address: '',
  academic_average: '',
  high_school_id: '',
  subjects: [],
  parent_name: '',
  parent_phone: '',
  parent_email: '',
  availability_days: [],
  passionate_about: '',
  favourite_subject: '',
  sports_played: '',
  favourite_movie_tv: '',
  dream_job: '',
  proudest_achievement: '',
  languages_spoken: [],
  fun_fact: '',
  pets: '',
  favourite_holiday: '',
  preferred_music_genre: '',
  siblings: '',
  like_about_school: '',
  free_time_activities: '',
  has_job: false,
  tags: [],
  goal_atar: '',
  dream_university_career: '',
  school_awards_aiming: '',
  learning_style: '',
  previous_tutoring_experience: false,
  previous_tutoring_good: '',
  previous_tutoring_bad: '',
  previous_tutoring_location: ''
};

const SUBJECT_OPTIONS = [
  'English', 'Mathematics', 'Chemistry', 'Physics', 'Biology',
  'History', 'Geography', 'Economics', 'Business', 'Accounting',
  'Art', 'Music', 'Drama', 'Physical Education', 'Health',
  'Computer Science', 'Design and Technology', 'Languages', 'Psychology'
];

const AVAILABILITY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const LANGUAGE_OPTIONS = ['English', 'Mandarin', 'Cantonese', 'Hindi', 'Spanish', 'French', 'German', 'Italian', 'Japanese', 'Korean', 'Arabic', 'Other'];

const TAG_OPTIONS = [
  { value: 'enthusiastic', label: 'Enthusiastic' },
  { value: 'hard working', label: 'Hard working' },
  { value: 'tired', label: 'Tired' },
  { value: 'quick learner', label: 'Quick learner' },
  { value: 'creative', label: 'Creative' },
  { value: 'analytical', label: 'Analytical' },
  { value: 'organized', label: 'Organized' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'shy', label: 'Shy' },
  { value: 'outgoing', label: 'Outgoing' },
  { value: 'curious', label: 'Curious' },
  { value: 'determined', label: 'Determined' }
];

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' }
];

const ACADEMIC_AVERAGE_OPTIONS = [
  { value: '', label: 'Select your average range' },
  { value: '<40%', label: '<40% averages' },
  { value: '40-50%', label: '40-50%' },
  { value: '50-60%', label: '50-60%' },
  { value: '60-70%', label: '60-70%' },
  { value: '70-80%', label: '70-80%' },
  { value: '80-90%', label: '80-90%' },
  { value: '90-100%', label: '90-100%' }
];

const DREAM_CAREER_OPTIONS = [
  { value: '', label: 'Select a dream path' },
  { value: 'Medicine', label: 'Medicine' },
  { value: 'Law', label: 'Law' },
  { value: 'Engineering', label: 'Engineering' },
  { value: 'Business', label: 'Business' },
  { value: 'Computer Science', label: 'Computer Science' },
  { value: 'Teaching', label: 'Teaching' },
  { value: 'Nursing', label: 'Nursing' },
  { value: 'Psychology', label: 'Psychology' },
  { value: 'Arts/Humanities', label: 'Arts/Humanities' },
  { value: 'Science', label: 'Science' },
  { value: 'Other', label: 'Other' }
];

const LEARNING_STYLE_OPTIONS = [
  { value: '', label: 'Select how you learn best' },
  { value: 'I learn visually', label: 'I learn visually' },
  { value: 'I learn with good explanations', label: 'I learn with good explanations' },
  { value: 'I learn by doing', label: 'I learn by doing' },
  { value: 'I learn by memorising', label: 'I learn by memorising' },
  { value: 'I learn by all methods', label: 'I learn by all methods' },
  { value: 'I dont know how i learn best', label: "I don't know how I learn best" }
];

const FIELD_LIMITS = {
  parent_name: { max: 100, label: 'Parent name' },
  parent_phone: { max: 20, label: 'Parent phone' },
  parent_email: { max: 100, label: 'Parent email' },
  home_address: { max: 500, label: 'Home address' },
  passionate_about: { max: 500, label: 'Passionate about' },
  favourite_subject: { max: 100, label: 'Favourite subject' },
  sports_played: { max: 100, label: 'Sports played' },
  favourite_movie_tv: { max: 100, label: 'Favourite movie/TV' },
  dream_job: { max: 100, label: 'Dream job' },
  proudest_achievement: { max: 500, label: 'Proudest achievement' },
  fun_fact: { max: 100, label: 'Fun fact' },
  pets: { max: 100, label: 'Pets' },
  favourite_holiday: { max: 100, label: 'Favourite holiday' },
  preferred_music_genre: { max: 100, label: 'Preferred music genre' },
  siblings: { max: 100, label: 'Siblings' },
  like_about_school: { max: 500, label: 'Like about school' },
  free_time_activities: { max: 500, label: 'Free time activities' },
  school_awards_aiming: { max: 500, label: 'School awards aiming' },
  previous_tutoring_good: { max: 500, label: 'Previous tutoring good' },
  previous_tutoring_bad: { max: 500, label: 'Previous tutoring bad' },
  previous_tutoring_location: { max: 100, label: 'Previous tutoring location' }
};

const STEP_METADATA = [
  {
    id: 'basics',
    number: '01',
    title: 'Basics',
    description: 'Start with the essentials so we can match you with the right support.',
    helperTitle: 'What to prepare',
    helperItems: [
      'Use your current school details and average band.',
      'Select at least four subjects you actively study.',
      'Only the core details in this step are required.'
    ],
    fields: ['date_of_birth', 'gender', 'home_address', 'academic_average', 'high_school_id', 'subjects']
  },
  {
    id: 'support',
    number: '02',
    title: 'Family & availability',
    description: 'Add a guardian contact and the days that usually work for tutoring.',
    helperTitle: 'What helps most',
    helperItems: [
      'Use the best parent or guardian contact for scheduling.',
      'Pick every day that could work, even if only sometimes.',
      'We only need at least one available day to continue.'
    ],
    fields: ['parent_name', 'parent_phone', 'parent_email', 'availability_days']
  },
  {
    id: 'about',
    number: '03',
    title: 'About you',
    description: 'Share the details that help tutors understand your personality and interests.',
    helperTitle: 'Quick tip',
    helperItems: [
      'Short answers are perfectly fine here.',
      'Pick language and personality chips that feel true to you.',
      'You can skip anything that does not apply.'
    ],
    fields: [
      'passionate_about', 'favourite_subject', 'sports_played', 'favourite_movie_tv', 'dream_job',
      'proudest_achievement', 'languages_spoken', 'fun_fact', 'pets', 'favourite_holiday',
      'preferred_music_genre', 'siblings', 'like_about_school', 'free_time_activities', 'has_job', 'tags'
    ]
  },
  {
    id: 'goals',
    number: '04',
    title: 'Goals & learning',
    description: 'Tell us what success looks like for you and how you learn best.',
    helperTitle: 'Strong profiles often include',
    helperItems: [
      'A realistic ATAR goal or dream pathway.',
      'The learning style that usually helps you most.',
      'Optional tutoring reflections if you have had tutoring before.'
    ],
    fields: [
      'goal_atar', 'dream_university_career', 'school_awards_aiming', 'learning_style',
      'previous_tutoring_experience', 'previous_tutoring_good', 'previous_tutoring_bad', 'previous_tutoring_location'
    ]
  },
  {
    id: 'review',
    number: '05',
    title: 'Review & submit',
    description: 'Take a final look before sending your profile for approval.',
    helperTitle: 'Before you submit',
    helperItems: [
      'Check the required basics and guardian details are accurate.',
      'Make sure your selected subjects and availability feel right.',
      'You can still go back and refine any section.'
    ],
    fields: []
  }
];

const CORE_REQUIRED_FIELDS = {
  0: ['date of birth', 'gender', 'home address', 'academic average', 'high school', 'at least 4 subjects'],
  1: ['parent or guardian name', 'phone number', 'email address', 'at least 1 available day']
};

const CompleteProfile = () => {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [highSchools, setHighSchools] = useState([]);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [postSubmitStatus, setPostSubmitStatus] = useState(localStorage.getItem('studentStatus') || 'pending_approval');
  const [validationErrors, setValidationErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const normaliseStudentProfile = (student) => ({
      ...INITIAL_FORM_DATA,
      date_of_birth: student?.date_of_birth ? String(student.date_of_birth).split('T')[0] : '',
      gender: student?.gender || '',
      home_address: student?.home_address || '',
      academic_average: student?.academic_average || '',
      high_school_id: student?.high_school_id ? String(student.high_school_id) : '',
      subjects: Array.isArray(student?.subjects) ? student.subjects : [],
      parent_name: student?.parent_name || '',
      parent_phone: student?.parent_phone || '',
      parent_email: student?.parent_email || '',
      availability_days: Array.isArray(student?.availability_days) ? student.availability_days : [],
      passionate_about: student?.passionate_about || '',
      favourite_subject: student?.favourite_subject || '',
      sports_played: student?.sports_played || '',
      favourite_movie_tv: student?.favourite_movie_tv || '',
      dream_job: student?.dream_job || '',
      proudest_achievement: student?.proudest_achievement || '',
      languages_spoken: Array.isArray(student?.languages_spoken) ? student.languages_spoken : [],
      fun_fact: student?.fun_fact || '',
      pets: student?.pets || '',
      favourite_holiday: student?.favourite_holiday || '',
      preferred_music_genre: student?.preferred_music_genre || '',
      siblings: student?.siblings || '',
      like_about_school: student?.like_about_school || '',
      free_time_activities: student?.free_time_activities || '',
      has_job: Boolean(student?.has_job),
      tags: Array.isArray(student?.tags) ? student.tags : [],
      goal_atar: student?.goal_atar ?? '',
      dream_university_career: student?.dream_university_career || '',
      school_awards_aiming: student?.school_awards_aiming || '',
      learning_style: student?.learning_style || '',
      previous_tutoring_experience: Boolean(student?.previous_tutoring_experience),
      previous_tutoring_good: student?.previous_tutoring_good || '',
      previous_tutoring_bad: student?.previous_tutoring_bad || '',
      previous_tutoring_location: student?.previous_tutoring_location || ''
    });

    const fetchInitialData = async () => {
      try {
        const [highSchoolsResponse, studentResponse] = await Promise.all([
          api.get('/students/high-schools'),
          api.get('/students/me')
        ]);

        setHighSchools(highSchoolsResponse.data);
        setFormData(normaliseStudentProfile(studentResponse.data));
      } catch (fetchError) {
        console.error('Error fetching profile setup data:', fetchError);
        setError('We could not load your saved profile details right now. You can still continue updating the form.');
      } finally {
        setInitializing(false);
      }
    };

    fetchInitialData();
  }, []);

  const selectedHighSchool = useMemo(
    () => highSchools.find((school) => String(school.id) === String(formData.high_school_id))?.name || 'Not selected yet',
    [formData.high_school_id, highSchools]
  );

  const getFieldLengthError = (fieldName, value) => {
    const fieldConfig = FIELD_LIMITS[fieldName];

    if (!fieldConfig || typeof value !== 'string' || value.length <= fieldConfig.max) {
      return '';
    }

    return `${fieldConfig.label} must be less than ${fieldConfig.max} characters`;
  };

  const getLengthErrors = (data, fields = Object.keys(FIELD_LIMITS)) => fields.reduce((errors, fieldName) => {
    const message = getFieldLengthError(fieldName, data[fieldName]);

    if (message) {
      errors[fieldName] = message;
    }

    return errors;
  }, {});

  const getStepErrors = (stepIndex, data = formData) => {
    const stepErrors = { ...getLengthErrors(data, STEP_METADATA[stepIndex].fields.filter((field) => FIELD_LIMITS[field])) };

    if (stepIndex === 0) {
      if (!data.date_of_birth) {
        stepErrors.date_of_birth = 'Date of birth is required';
      }

      if (!data.gender) {
        stepErrors.gender = 'Gender is required';
      }

      if (!data.home_address.trim()) {
        stepErrors.home_address = 'Home address is required';
      }

      if (!data.academic_average) {
        stepErrors.academic_average = 'Academic average is required';
      }

      if (!data.high_school_id) {
        stepErrors.high_school_id = 'High school is required';
      }

      if (data.subjects.length < 4) {
        stepErrors.subjects = 'Please select at least 4 subjects';
      }
    }

    if (stepIndex === 1) {
      if (!data.parent_name.trim()) {
        stepErrors.parent_name = 'Parent or guardian name is required';
      }

      if (!data.parent_phone.trim()) {
        stepErrors.parent_phone = 'Parent or guardian phone is required';
      }

      if (!data.parent_email.trim()) {
        stepErrors.parent_email = 'Parent or guardian email is required';
      }

      if (data.availability_days.length < 1) {
        stepErrors.availability_days = 'Please choose at least 1 available day';
      }
    }

    return stepErrors;
  };

  const getAllErrors = (data = formData) => {
    const collectedErrors = { ...getLengthErrors(data) };

    STEP_METADATA.forEach((step, stepIndex) => {
      if (step.fields.length > 0) {
        Object.assign(collectedErrors, getStepErrors(stepIndex, data));
      }
    });

    return collectedErrors;
  };

  const clearErrorsForFields = (errors, fields) => {
    const nextErrors = { ...errors };
    fields.forEach((field) => delete nextErrors[field]);
    return nextErrors;
  };

  const syncValidationAfterChange = (fieldName, nextData) => {
    setValidationErrors((previousErrors) => {
      let nextErrors = { ...previousErrors };

      if (FIELD_LIMITS[fieldName]) {
        const message = getFieldLengthError(fieldName, nextData[fieldName]);

        if (message) {
          nextErrors[fieldName] = message;
        } else {
          delete nextErrors[fieldName];
        }
      }

      if (fieldName === 'subjects' && nextData.subjects.length >= 4) {
        delete nextErrors.subjects;
      }

      if (fieldName === 'availability_days' && nextData.availability_days.length >= 1) {
        delete nextErrors.availability_days;
      }

      if (['date_of_birth', 'gender', 'academic_average', 'high_school_id'].includes(fieldName) && nextData[fieldName]) {
        delete nextErrors[fieldName];
      }

      if (['home_address', 'parent_name', 'parent_phone', 'parent_email'].includes(fieldName) && nextData[fieldName].trim()) {
        delete nextErrors[fieldName];
      }

      if (fieldName === 'previous_tutoring_experience' && !nextData.previous_tutoring_experience) {
        nextErrors = clearErrorsForFields(nextErrors, ['previous_tutoring_good', 'previous_tutoring_bad', 'previous_tutoring_location']);
      }

      return nextErrors;
    });
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    let nextData = formData;

    if (type === 'checkbox') {
      if (['subjects', 'availability_days', 'languages_spoken', 'tags'].includes(name)) {
        nextData = {
          ...formData,
          [name]: checked
            ? [...formData[name], value]
            : formData[name].filter((item) => item !== value)
        };
      } else if (name === 'previous_tutoring_experience') {
        nextData = {
          ...formData,
          previous_tutoring_experience: checked,
          previous_tutoring_good: checked ? formData.previous_tutoring_good : '',
          previous_tutoring_bad: checked ? formData.previous_tutoring_bad : '',
          previous_tutoring_location: checked ? formData.previous_tutoring_location : ''
        };
      } else {
        nextData = {
          ...formData,
          [name]: checked
        };
      }
    } else {
      nextData = {
        ...formData,
        [name]: value
      };
    }

    setFormData(nextData);
    syncValidationAfterChange(name, nextData);
    setError('');
  };

  const goToNextStep = () => {
    const stepErrors = getStepErrors(currentStep);

    if (Object.keys(stepErrors).length > 0) {
      setValidationErrors((previousErrors) => ({ ...previousErrors, ...stepErrors }));
      setError('Please complete the required fields in this step before continuing.');
      return;
    }

    setValidationErrors((previousErrors) => clearErrorsForFields(previousErrors, STEP_METADATA[currentStep].fields));
    setError('');
    setCurrentStep((previousStep) => Math.min(previousStep + 1, STEP_METADATA.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToPreviousStep = () => {
    setError('');
    setCurrentStep((previousStep) => Math.max(previousStep - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToStep = (targetStep) => {
    if (targetStep === currentStep) {
      return;
    }

    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      setError('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    for (let stepIndex = 0; stepIndex < targetStep; stepIndex += 1) {
      const stepErrors = getStepErrors(stepIndex);

      if (Object.keys(stepErrors).length > 0) {
        setValidationErrors((previousErrors) => ({ ...previousErrors, ...stepErrors }));
        setCurrentStep(stepIndex);
        setError('Please complete the required fields in the current section before moving ahead.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    setCurrentStep(targetStep);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getProgressPercentage = () => Math.round(((currentStep + 1) / STEP_METADATA.length) * 100);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const allErrors = getAllErrors(formData);

    if (Object.keys(allErrors).length > 0) {
      const firstInvalidStep = STEP_METADATA.findIndex((step, stepIndex) => (
        step.fields.length > 0 && Object.keys(getStepErrors(stepIndex, formData)).length > 0
      ));

      setValidationErrors(allErrors);
      setCurrentStep(firstInvalidStep >= 0 ? firstInvalidStep : 0);
      setError('Please fix the highlighted fields before submitting your profile.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setLoading(true);

    try {
      const response = await api.put('/students/profile', formData);
      const nextStatus = response.data?.sign_up_status || localStorage.getItem('studentStatus') || 'pending_approval';

      localStorage.setItem('studentStatus', nextStatus);
      localStorage.setItem('profileCompleted', 'true');

      setPostSubmitStatus(nextStatus);
      setProfileCompleted(true);
      setError('');
    } catch (submitError) {
      if (submitError.response?.data?.errors) {
        const serverErrors = submitError.response.data.errors;
        setValidationErrors(serverErrors);

        const firstServerErrorStep = STEP_METADATA.findIndex((step) => (
          step.fields.some((field) => Object.prototype.hasOwnProperty.call(serverErrors, field))
        ));

        if (firstServerErrorStep >= 0) {
          setCurrentStep(firstServerErrorStep);
        }
      }

      setError(submitError.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const renderFieldError = (fieldName) => (
    validationErrors[fieldName] ? <div className="complete-profile-field-error">{validationErrors[fieldName]}</div> : null
  );

  const renderCharacterCount = (fieldName, value) => (
    FIELD_LIMITS[fieldName] ? (
      <div className="complete-profile-character-count">
        {value ? value.length : 0}/{FIELD_LIMITS[fieldName].max}
      </div>
    ) : null
  );

  const renderTextField = ({
    name,
    label,
    helper,
    placeholder,
    required = false,
    type = 'text',
    fullWidth = false,
    min,
    max,
    step
  }) => (
    <div className={`complete-profile-field ${fullWidth ? 'full-width' : ''}`}>
      <div className="complete-profile-label-row">
        <label htmlFor={name} className="complete-profile-label">
          {label}
          {required ? <span className="complete-profile-required">Required</span> : null}
        </label>
        {FIELD_LIMITS[name] ? renderCharacterCount(name, formData[name]) : null}
      </div>
      {helper ? <p className="complete-profile-helper">{helper}</p> : null}
      <input
        id={name}
        type={type}
        name={name}
        value={formData[name]}
        onChange={handleChange}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        autoComplete="off"
      />
      {renderFieldError(name)}
    </div>
  );

  const renderTextAreaField = ({
    name,
    label,
    helper,
    placeholder,
    required = false,
    fullWidth = false,
    rows = 4
  }) => (
    <div className={`complete-profile-field ${fullWidth ? 'full-width' : ''}`}>
      <div className="complete-profile-label-row">
        <label htmlFor={name} className="complete-profile-label">
          {label}
          {required ? <span className="complete-profile-required">Required</span> : null}
        </label>
        {FIELD_LIMITS[name] ? renderCharacterCount(name, formData[name]) : null}
      </div>
      {helper ? <p className="complete-profile-helper">{helper}</p> : null}
      <textarea
        id={name}
        name={name}
        value={formData[name]}
        onChange={handleChange}
        placeholder={placeholder}
        rows={rows}
      />
      {renderFieldError(name)}
    </div>
  );

  const renderSelectField = ({ name, label, helper, options, required = false, fullWidth = false }) => (
    <div className={`complete-profile-field ${fullWidth ? 'full-width' : ''}`}>
      <div className="complete-profile-label-row">
        <label htmlFor={name} className="complete-profile-label">
          {label}
          {required ? <span className="complete-profile-required">Required</span> : null}
        </label>
      </div>
      {helper ? <p className="complete-profile-helper">{helper}</p> : null}
      <select id={name} name={name} value={formData[name]} onChange={handleChange}>
        {options.map((option) => (
          <option key={`${name}-${option.value || 'empty'}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {renderFieldError(name)}
    </div>
  );

  const renderChipGroup = ({
    name,
    label,
    helper,
    options,
    required = false,
    fullWidth = true,
    countLabel
  }) => {
    const normalizedOptions = options.map((option) => (typeof option === 'string'
      ? { value: option, label: option }
      : option));

    const selectedCount = formData[name].length;

    return (
      <div className={`complete-profile-field ${fullWidth ? 'full-width' : ''}`}>
        <div className="complete-profile-label-row">
          <label className="complete-profile-label">
            {label}
            {required ? <span className="complete-profile-required">Required</span> : null}
          </label>
          <span className="complete-profile-selection-count">
            {selectedCount} selected{countLabel ? ` • ${countLabel}` : ''}
          </span>
        </div>
        {helper ? <p className="complete-profile-helper">{helper}</p> : null}
        <div className="complete-profile-chip-grid">
          {normalizedOptions.map((option) => {
            const isSelected = formData[name].includes(option.value);

            return (
              <label
                key={`${name}-${option.value}`}
                className={`complete-profile-chip ${isSelected ? 'is-selected' : ''}`}
              >
                <input
                  type="checkbox"
                  name={name}
                  value={option.value}
                  checked={isSelected}
                  onChange={handleChange}
                />
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
        {renderFieldError(name)}
      </div>
    );
  };

  const renderToggleField = ({ name, label, helper }) => (
    <div className="complete-profile-field full-width">
      <div className="complete-profile-toggle-card">
        <div>
          <label htmlFor={name} className="complete-profile-label">{label}</label>
          {helper ? <p className="complete-profile-helper compact">{helper}</p> : null}
        </div>
        <label className="complete-profile-switch" htmlFor={name}>
          <input
            id={name}
            type="checkbox"
            name={name}
            checked={formData[name]}
            onChange={handleChange}
          />
          <span className="complete-profile-slider" />
        </label>
      </div>
    </div>
  );

  const renderBasicsStep = () => (
    <>
      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>Your study basics</h3>
          <p>These details are used to start building your student profile.</p>
        </div>
        <div className="complete-profile-field-grid two-columns">
          {renderTextField({ name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true })}
          {renderSelectField({ name: 'gender', label: 'Gender', required: true, options: GENDER_OPTIONS })}
          {renderTextAreaField({
            name: 'home_address',
            label: 'Home address',
            helper: 'A short address is enough. You do not need to add extra details.',
            required: true,
            fullWidth: true,
            rows: 3
          })}
          {renderSelectField({
            name: 'academic_average',
            label: 'Current academic average',
            helper: 'Choose the band that best matches your recent results.',
            required: true,
            options: ACADEMIC_AVERAGE_OPTIONS
          })}
          {renderSelectField({
            name: 'high_school_id',
            label: 'High school',
            helper: 'Select your current school.',
            required: true,
            options: [
              { value: '', label: highSchools.length ? 'Select high school' : 'Loading high schools...' },
              ...highSchools.map((school) => ({ value: String(school.id), label: school.name }))
            ]
          })}
        </div>
      </div>

      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>Subjects you study</h3>
          <p>Select at least four subjects so we can understand your current workload.</p>
        </div>
        {renderChipGroup({
          name: 'subjects',
          label: 'Subjects',
          helper: 'Pick every subject you currently take at school.',
          options: SUBJECT_OPTIONS,
          required: true,
          countLabel: 'minimum 4'
        })}
      </div>
    </>
  );

  const renderSupportStep = () => (
    <>
      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>Parent or guardian contact</h3>
          <p>We use this for scheduling, approvals, and important updates.</p>
        </div>
        <div className="complete-profile-field-grid two-columns">
          {renderTextField({
            name: 'parent_name',
            label: 'Full name',
            helper: 'Please add the primary parent or guardian contact.',
            required: true,
            fullWidth: true
          })}
          {renderTextField({ name: 'parent_phone', label: 'Phone number', required: true })}
          {renderTextField({ name: 'parent_email', label: 'Email address', type: 'email', required: true })}
        </div>
      </div>

      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>Weekly availability</h3>
          <p>Choose all the days that could generally work for tutoring.</p>
        </div>
        {renderChipGroup({
          name: 'availability_days',
          label: 'Available days',
          helper: 'Select at least one day to continue.',
          options: AVAILABILITY_OPTIONS,
          required: true,
          countLabel: 'choose 1 or more'
        })}
      </div>
    </>
  );

  const renderAboutStep = () => (
    <>
      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>Interests and personality</h3>
          <p>These answers help tutors make sessions more personal and engaging.</p>
        </div>
        <div className="complete-profile-field-grid two-columns">
          {renderTextAreaField({ name: 'passionate_about', label: 'What are you passionate about?', rows: 3, fullWidth: true })}
          {renderTextField({ name: 'favourite_subject', label: 'Favourite subject at school' })}
          {renderTextField({ name: 'sports_played', label: 'Sports you play' })}
          {renderTextField({ name: 'favourite_movie_tv', label: 'Favourite movie or TV show' })}
          {renderTextField({ name: 'dream_job', label: 'Dream job' })}
          {renderTextAreaField({ name: 'proudest_achievement', label: 'Proudest achievement', rows: 3, fullWidth: true })}
          {renderChipGroup({ name: 'languages_spoken', label: 'Languages spoken', helper: 'Select any languages you speak.', options: LANGUAGE_OPTIONS })}
          {renderTextField({ name: 'fun_fact', label: 'Fun fact about you' })}
          {renderTextField({ name: 'pets', label: 'Pets' })}
          {renderTextField({ name: 'favourite_holiday', label: 'Favourite holiday destination' })}
          {renderTextField({ name: 'preferred_music_genre', label: 'Preferred music genre' })}
          {renderTextField({ name: 'siblings', label: 'Siblings' })}
        </div>
      </div>

      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>School life and habits</h3>
          <p>Add a little more context about your day-to-day life.</p>
        </div>
        <div className="complete-profile-field-grid two-columns">
          {renderTextAreaField({ name: 'like_about_school', label: 'What do you like about school?', rows: 3, fullWidth: true })}
          {renderTextAreaField({ name: 'free_time_activities', label: 'What do you do in your free time?', rows: 3, fullWidth: true })}
          {renderToggleField({ name: 'has_job', label: 'Do you currently have a job?', helper: 'A simple yes or no is enough.' })}
          {renderChipGroup({
            name: 'tags',
            label: 'Which tags describe you best?',
            helper: 'Pick any personality tags that feel like a good match.',
            options: TAG_OPTIONS
          })}
        </div>
      </div>
    </>
  );

  const renderGoalsStep = () => (
    <>
      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>Your goals</h3>
          <p>Share the outcomes you are working toward this year.</p>
        </div>
        <div className="complete-profile-field-grid two-columns">
          {renderTextField({
            name: 'goal_atar',
            label: 'Goal ATAR',
            type: 'number',
            min: '50',
            max: '99.95',
            step: '0.05',
            placeholder: 'e.g. 85.00'
          })}
          {renderSelectField({
            name: 'dream_university_career',
            label: 'Dream university or career path',
            options: DREAM_CAREER_OPTIONS
          })}
          {renderTextAreaField({
            name: 'school_awards_aiming',
            label: 'School awards or milestones you are aiming for',
            helper: 'For example: DUX, high distinctions, or a course award.',
            fullWidth: true,
            rows: 3
          })}
        </div>
      </div>

      <div className="complete-profile-subsection">
        <div className="complete-profile-subsection-header">
          <h3>How you learn best</h3>
          <p>These details help tutors tailor explanations and lesson structure.</p>
        </div>
        <div className="complete-profile-field-grid two-columns">
          {renderSelectField({ name: 'learning_style', label: 'Preferred learning style', options: LEARNING_STYLE_OPTIONS, fullWidth: true })}
          {renderToggleField({
            name: 'previous_tutoring_experience',
            label: 'Have you had tutoring before?',
            helper: 'Turn this on if you would like to share previous tutoring experiences.'
          })}

          {formData.previous_tutoring_experience ? (
            <>
              {renderTextAreaField({
                name: 'previous_tutoring_good',
                label: 'What worked well in previous tutoring?',
                fullWidth: true,
                rows: 3
              })}
              {renderTextAreaField({
                name: 'previous_tutoring_bad',
                label: 'What did not work well?',
                fullWidth: true,
                rows: 3
              })}
              {renderTextField({
                name: 'previous_tutoring_location',
                label: 'Where did the tutoring happen?',
                helper: 'For example: online, school, tutoring centre, or home.'
              })}
            </>
          ) : null}
        </div>
      </div>
    </>
  );

  const renderReviewItem = (label, value) => (
    <li>
      <span>{label}</span>
      <strong>{value || 'Not provided'}</strong>
    </li>
  );

  const renderReviewStep = () => (
    <div className="complete-profile-review-grid">
      <div className="complete-profile-review-card">
        <div className="complete-profile-review-header">
          <h3>Basics</h3>
          <span>Core details</span>
        </div>
        <ul className="complete-profile-review-list">
          {renderReviewItem('Date of birth', formData.date_of_birth)}
          {renderReviewItem('Gender', formData.gender)}
          {renderReviewItem('Home address', formData.home_address)}
          {renderReviewItem('Average band', formData.academic_average)}
          {renderReviewItem('High school', selectedHighSchool)}
          {renderReviewItem('Subjects', formData.subjects.join(', '))}
        </ul>
      </div>

      <div className="complete-profile-review-card">
        <div className="complete-profile-review-header">
          <h3>Family & availability</h3>
          <span>Scheduling support</span>
        </div>
        <ul className="complete-profile-review-list">
          {renderReviewItem('Parent or guardian', formData.parent_name)}
          {renderReviewItem('Phone', formData.parent_phone)}
          {renderReviewItem('Email', formData.parent_email)}
          {renderReviewItem('Available days', formData.availability_days.join(', '))}
        </ul>
      </div>

      <div className="complete-profile-review-card">
        <div className="complete-profile-review-header">
          <h3>About you</h3>
          <span>Personality snapshot</span>
        </div>
        <ul className="complete-profile-review-list">
          {renderReviewItem('Passionate about', formData.passionate_about)}
          {renderReviewItem('Favourite subject', formData.favourite_subject)}
          {renderReviewItem('Languages', formData.languages_spoken.join(', '))}
          {renderReviewItem('Fun fact', formData.fun_fact)}
          {renderReviewItem('Tags', formData.tags.join(', '))}
          {renderReviewItem('Has a job', formData.has_job ? 'Yes' : 'No')}
        </ul>
      </div>

      <div className="complete-profile-review-card">
        <div className="complete-profile-review-header">
          <h3>Goals & learning</h3>
          <span>Future focus</span>
        </div>
        <ul className="complete-profile-review-list">
          {renderReviewItem('Goal ATAR', formData.goal_atar)}
          {renderReviewItem('Dream pathway', formData.dream_university_career)}
          {renderReviewItem('Learning style', formData.learning_style)}
          {renderReviewItem('Previous tutoring', formData.previous_tutoring_experience ? 'Yes' : 'No')}
          {formData.previous_tutoring_experience ? renderReviewItem('Tutoring location', formData.previous_tutoring_location) : null}
        </ul>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 0:
        return renderBasicsStep();
      case 1:
        return renderSupportStep();
      case 2:
        return renderAboutStep();
      case 3:
        return renderGoalsStep();
      case 4:
        return renderReviewStep();
      default:
        return null;
    }
  };

  const currentStepConfig = STEP_METADATA[currentStep];
  const progressPercentage = getProgressPercentage();
  const requiredFieldsForStep = CORE_REQUIRED_FIELDS[currentStep] || [];
  const completedRequiredSteps = [0, 1].filter((stepIndex) => Object.keys(getStepErrors(stepIndex)).length === 0).length;
  const sidebarRequirementTitle = requiredFieldsForStep.length
    ? 'Core items for this section'
    : currentStep === STEP_METADATA.length - 1
      ? 'Final review ready'
      : 'Optional but helpful';
  const sidebarRequirementText = currentStep === STEP_METADATA.length - 1
    ? 'You have reached the final review. Use the cards above to double-check everything before submitting.'
    : 'This section is optional, but richer answers give tutors better context for personalising support.';

  if (profileCompleted) {
    const goesBackToPayment = postSubmitStatus === 'payment_pending';
    const awaitingApproval = postSubmitStatus === 'pending_approval';
    const successTitle = awaitingApproval ? 'Your profile is complete' : 'Your profile has been updated';
    const successPill = awaitingApproval ? 'Profile submitted' : 'Profile updated';
    const successMessage = goesBackToPayment
      ? 'Your changes have been saved. Review your details anytime, then return to payment when you are ready.'
      : awaitingApproval
        ? 'Everything has been sent for final approval. You can head back to your dashboard while the team reviews your details.'
        : 'Your latest profile details are now saved to your account.';
    const successAction = goesBackToPayment ? '/student/payment' : '/student/dashboard';
    const successActionLabel = goesBackToPayment ? 'Back to payment' : 'Go to student dashboard';

    return (
      <div className="complete-profile-page complete-profile-success-state">
        <div className="complete-profile-success-card">
          <div className="complete-profile-success-icon">✓</div>
          <span className="complete-profile-success-pill">{successPill}</span>
          <h2>{successTitle}</h2>
          <p>{successMessage}</p>
          <button
            type="button"
            className="complete-profile-button complete-profile-button-primary"
            onClick={() => navigate(successAction)}
          >
            {successActionLabel}
          </button>
        </div>
      </div>
    );
  }

  if (initializing) {
    return (
      <div className="complete-profile-page complete-profile-success-state">
        <div className="complete-profile-success-card">
          <div className="complete-profile-success-icon complete-profile-loading-icon">…</div>
          <span className="complete-profile-success-pill">Loading profile</span>
          <h2>Bringing in your saved details</h2>
          <p>
            Any information you already entered will be reused automatically so you do not have to repeat yourself.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="complete-profile-page">
      <div className="complete-profile-shell">
        <section className="complete-profile-hero">
          <div className="complete-profile-hero-copy">
            <span className="complete-profile-eyebrow">Student onboarding</span>
            <h1>Build your profile one step at a time</h1>
            <p>
              This quick wizard keeps things simple, grouped, and easy to review before submission.
            </p>
          </div>

          <div className="complete-profile-hero-card">
            <div className="complete-profile-hero-stat">
              <span>Progress</span>
              <strong>{progressPercentage}%</strong>
            </div>
            <div className="complete-profile-hero-stat">
              <span>Current step</span>
              <strong>{currentStepConfig.number} · {currentStepConfig.title}</strong>
            </div>
            <div className="complete-profile-hero-stat">
              <span>Core steps completed</span>
              <strong>{completedRequiredSteps}/2</strong>
            </div>
          </div>
        </section>

        <div className="complete-profile-layout">
          <div className="complete-profile-main-card">
            <div className="complete-profile-progress-block">
              <div>
                <span className="complete-profile-progress-label">Step {currentStep + 1} of {STEP_METADATA.length}</span>
                <h2>{currentStepConfig.title}</h2>
              </div>
              <div className="complete-profile-progress-bar" aria-hidden="true">
                <span style={{ width: `${progressPercentage}%` }} />
              </div>
            </div>

            <div className="complete-profile-stepper" role="tablist" aria-label="Complete profile steps">
              {STEP_METADATA.map((step, index) => {
                const stepHasErrors = index <= currentStep && step.fields.length > 0 && Object.keys(getStepErrors(index)).length > 0;
                const stepState = index === currentStep ? 'active' : index < currentStep ? 'complete' : 'upcoming';

                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`complete-profile-step-button ${stepState} ${stepHasErrors ? 'has-errors' : ''}`}
                    onClick={() => goToStep(index)}
                  >
                    <span className="complete-profile-step-index">{step.number}</span>
                    <span className="complete-profile-step-text">
                      <strong>{step.title}</strong>
                      <small>{step.description}</small>
                    </span>
                  </button>
                );
              })}
            </div>

            {error ? <div className="complete-profile-error-banner">{error}</div> : null}

            <form className="complete-profile-form" onSubmit={handleSubmit} noValidate>
              <div className="complete-profile-step-intro">
                <span className="complete-profile-step-kicker">{currentStepConfig.number}</span>
                <div>
                  <h3>{currentStepConfig.title}</h3>
                  <p>{currentStepConfig.description}</p>
                </div>
              </div>

              {renderCurrentStep()}

              <div className="complete-profile-actions">
                <button
                  type="button"
                  className="complete-profile-button complete-profile-button-secondary"
                  onClick={goToPreviousStep}
                  disabled={currentStep === 0 || loading}
                >
                  Back
                </button>

                {currentStep < STEP_METADATA.length - 1 ? (
                  <button
                    type="button"
                    className="complete-profile-button complete-profile-button-primary"
                    onClick={goToNextStep}
                    disabled={loading}
                  >
                    Next step
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="complete-profile-button complete-profile-button-primary"
                    disabled={loading}
                  >
                    {loading ? 'Submitting...' : 'Submit profile'}
                  </button>
                )}
              </div>
            </form>
          </div>

          <aside className="complete-profile-sidebar">
            <div className="complete-profile-side-card">
              <span className="complete-profile-side-kicker">Need to complete now</span>
              <h3>{currentStepConfig.helperTitle}</h3>
              <ul className="complete-profile-side-list">
                {currentStepConfig.helperItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="complete-profile-side-card">
              <span className="complete-profile-side-kicker">Quick snapshot</span>
              <h3>Your profile at a glance</h3>
              <div className="complete-profile-summary-grid">
                <div className="complete-profile-summary-item">
                  <span>Subjects</span>
                  <strong>{formData.subjects.length}</strong>
                </div>
                <div className="complete-profile-summary-item">
                  <span>Available days</span>
                  <strong>{formData.availability_days.length}</strong>
                </div>
                <div className="complete-profile-summary-item">
                  <span>Languages</span>
                  <strong>{formData.languages_spoken.length}</strong>
                </div>
                <div className="complete-profile-summary-item">
                  <span>Tags</span>
                  <strong>{formData.tags.length}</strong>
                </div>
              </div>
              <div className="complete-profile-summary-note">
                <span>School</span>
                <strong>{selectedHighSchool}</strong>
              </div>
            </div>

            <div className="complete-profile-side-card accent">
              <span className="complete-profile-side-kicker">Required fields</span>
              <h3>{sidebarRequirementTitle}</h3>
              {requiredFieldsForStep.length ? (
                <ul className="complete-profile-side-list compact">
                  {requiredFieldsForStep.map((fieldName) => (
                    <li key={fieldName}>{fieldName}</li>
                  ))}
                </ul>
              ) : (
                <p className="complete-profile-side-text">
                  {sidebarRequirementText}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default CompleteProfile;