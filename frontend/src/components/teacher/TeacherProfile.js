import React, { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import '../styles/TeacherProfile.css';

const EMPTY_FORM = {
  date_of_birth: '',
  gender: '',
  phone_number: '',
  qualification: '',
  atar_score: '',
  academic_awards: '',
  teaching_subjects: '',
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
  available_days: '',
  max_hours: ''
};

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' }
];

const STUDY_MODE_OPTIONS = [
  { value: '', label: 'Select study mode' },
  { value: 'full_time', label: 'Full time' },
  { value: 'part_time', label: 'Part time' }
];

const APPLICATION_STATUS_LABELS = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  interview_scheduled: 'Interview scheduled',
  interview_completed: 'Interview completed',
  active: 'Active'
};

const listToText = (value) => (Array.isArray(value) ? value.join(', ') : '');

const textToList = (value) => value
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const toOptionalInteger = (value) => {
  if (value === '' || value === null || typeof value === 'undefined') {
    return null;
  }

  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const resolveAssetUrl = (assetPath) => {
  if (!assetPath) {
    return '';
  }

  if (/^https?:\/\//i.test(assetPath)) {
    return assetPath;
  }

  const apiBaseUrl = String(process.env.REACT_APP_API_URL || '').trim().replace(/\/$/, '');
  if (apiBaseUrl) {
    return `${apiBaseUrl.replace(/\/api$/, '')}${assetPath}`;
  }

  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return `http://localhost:5001${assetPath}`;
  }

  return assetPath;
};

const mapTeacherToForm = (teacher) => ({
  date_of_birth: teacher?.date_of_birth ? String(teacher.date_of_birth).split('T')[0] : '',
  gender: teacher?.gender || '',
  phone_number: teacher?.phone_number || '',
  qualification: teacher?.qualification || '',
  atar_score: teacher?.atar_score || '',
  academic_awards: teacher?.academic_awards || '',
  teaching_subjects: listToText(teacher?.teaching_subjects),
  tutoring_experience: Boolean(teacher?.tutoring_experience),
  tutoring_details: teacher?.tutoring_details || '',
  currently_working: Boolean(teacher?.currently_working),
  current_job: teacher?.current_job || '',
  current_job_duration: teacher?.current_job_duration || '',
  current_job_hours: teacher?.current_job_hours ? String(teacher.current_job_hours) : '',
  currently_studying: Boolean(teacher?.currently_studying),
  university_course: teacher?.university_course || '',
  study_mode: teacher?.study_mode || '',
  study_year: teacher?.study_year ? String(teacher.study_year) : '',
  description: teacher?.description || '',
  how_hear_about_us: teacher?.how_hear_about_us || '',
  available_days: listToText(teacher?.available_days),
  max_hours: teacher?.max_hours ? String(teacher.max_hours) : ''
});

const getApplicationStatusMeta = (statusValue) => {
  const normalizedStatus = String(statusValue || 'pending').toLowerCase();

  return {
    badgeClassName: `teacher-profile-status-badge status-${normalizedStatus.replace(/_/g, '-')}`,
    label: APPLICATION_STATUS_LABELS[normalizedStatus] || normalizedStatus.replace(/_/g, ' ')
  };
};

const TeacherProfile = () => {
  const { updateUser } = useAuth();
  const [teacher, setTeacher] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pictureUploading, setPictureUploading] = useState(false);

  useEffect(() => {
    const fetchTeacherProfile = async () => {
      try {
        const response = await api.get('/teachers/me');
        setTeacher(response.data);
        setFormData(mapTeacherToForm(response.data));
      } catch (fetchError) {
        console.error('Error fetching teacher profile:', fetchError);
        toast.error('Failed to load your profile. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchTeacherProfile();
  }, []);

  const completionStats = useMemo(() => {
    const completed = [
      formData.phone_number,
      formData.qualification,
      formData.teaching_subjects,
      formData.description,
      formData.available_days
    ].filter((value) => String(value || '').trim()).length;

    return {
      completed,
      total: 5,
      percent: Math.round((completed / 5) * 100)
    };
  }, [formData]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const buildPayload = () => ({
    date_of_birth: formData.date_of_birth || null,
    gender: formData.gender || null,
    phone_number: formData.phone_number.trim() || null,
    qualification: formData.qualification.trim() || null,
    atar_score: formData.atar_score.trim() || null,
    academic_awards: formData.academic_awards.trim() || null,
    teaching_subjects: textToList(formData.teaching_subjects),
    tutoring_experience: formData.tutoring_experience,
    tutoring_details: formData.tutoring_details.trim() || null,
    currently_working: formData.currently_working,
    current_job: formData.current_job.trim() || null,
    current_job_duration: formData.current_job_duration.trim() || null,
    current_job_hours: toOptionalInteger(formData.current_job_hours),
    currently_studying: formData.currently_studying,
    university_course: formData.university_course.trim() || null,
    study_mode: formData.study_mode || null,
    study_year: toOptionalInteger(formData.study_year),
    description: formData.description.trim() || null,
    how_hear_about_us: formData.how_hear_about_us.trim() || null,
    available_days: textToList(formData.available_days),
    max_hours: toOptionalInteger(formData.max_hours)
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = buildPayload();
      const response = await api.put('/teachers/profile', payload);
      setTeacher((current) => ({
        ...current,
        ...response.data.teacher
      }));
      toast.success('Profile updated successfully.');
    } catch (saveError) {
      console.error('Error updating teacher profile:', saveError);
      toast.error(saveError.response?.data?.message || 'Failed to update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleProfilePictureChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setPictureUploading(true);

    try {
      const uploadData = new FormData();
      uploadData.append('profilePicture', file);

      const response = await api.post('/teachers/profile-picture', uploadData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setTeacher((current) => ({
        ...current,
        profile_picture: response.data.user.profile_picture
      }));
      updateUser({ profile_picture: response.data.user.profile_picture });
      toast.success('Profile picture updated successfully.');
    } catch (uploadError) {
      console.error('Error uploading profile picture:', uploadError);
      toast.error(uploadError.response?.data?.message || 'Failed to upload profile picture.');
    } finally {
      setPictureUploading(false);
      event.target.value = '';
    }
  };

  const profilePictureUrl = resolveAssetUrl(teacher?.profile_picture);
  const initials = teacher ? `${teacher.first_name?.charAt(0) || ''}${teacher.last_name?.charAt(0) || ''}`.trim() || 'T' : 'T';
  const applicationStatus = getApplicationStatusMeta(teacher?.application_status);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="teacher-profile-page">
      <div className="teacher-profile-shell">
        <section className="teacher-profile-hero">
          <div className="teacher-profile-hero-copy">
            <span className="teacher-profile-eyebrow">Teacher Profile</span>
            <h1>Keep your tutor profile current.</h1>
            <p>
              Update the details admins use to review your background, availability, and teaching strengths.
            </p>
            <div className="teacher-profile-picture-panel">
              <div className="teacher-profile-picture-frame">
                {profilePictureUrl ? (
                  <img src={profilePictureUrl} alt={teacher ? `${teacher.first_name} ${teacher.last_name}` : 'Teacher'} className="teacher-profile-picture-image" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="teacher-profile-picture-copy">
                <strong>Profile picture</strong>
                <p>Upload a clear headshot so admins can identify your account more easily.</p>
                <label className="teacher-profile-picture-button">
                  <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={handleProfilePictureChange} disabled={pictureUploading} />
                  {pictureUploading ? 'Uploading...' : 'Upload picture'}
                </label>
              </div>
            </div>
          </div>
          <div className="teacher-profile-hero-card">
            <div className="teacher-profile-stat">
              <span>Profile completion</span>
              <strong>{completionStats.percent}%</strong>
            </div>
            <div className="teacher-profile-stat">
              <span>Application status</span>
              <strong>
                <span className={applicationStatus.badgeClassName}>{applicationStatus.label}</span>
              </strong>
            </div>
            <div className="teacher-profile-stat">
              <span>Milestones completed</span>
              <strong>{teacher?.milestones_completed || 0} / {teacher?.milestones?.length || 0}</strong>
            </div>
          </div>
        </section>

        <div className="teacher-profile-layout">
          <form className="teacher-profile-form-card" onSubmit={handleSubmit}>
            <section className="teacher-profile-section">
              <div className="teacher-profile-section-header">
                <div>
                  <span className="teacher-profile-kicker">Identity</span>
                  <h2>Personal details</h2>
                </div>
                <p>Name and email come from your account. The rest can be updated here.</p>
              </div>

              <div className="teacher-profile-grid teacher-profile-grid--two">
                <div className="teacher-profile-field teacher-profile-field--read-only">
                  <label>First name</label>
                  <div>{teacher?.first_name || 'N/A'}</div>
                </div>
                <div className="teacher-profile-field teacher-profile-field--read-only">
                  <label>Last name</label>
                  <div>{teacher?.last_name || 'N/A'}</div>
                </div>
                <div className="teacher-profile-field teacher-profile-field--read-only teacher-profile-field--full">
                  <label>Email address</label>
                  <div>{teacher?.email || 'N/A'}</div>
                </div>
                <label className="teacher-profile-field">
                  <span>Date of birth</span>
                  <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} />
                </label>
                <label className="teacher-profile-field">
                  <span>Gender</span>
                  <select name="gender" value={formData.gender} onChange={handleChange}>
                    {GENDER_OPTIONS.map((option) => (
                      <option key={option.value || 'blank'} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="teacher-profile-field">
                  <span>Phone number</span>
                  <input type="tel" name="phone_number" value={formData.phone_number} onChange={handleChange} placeholder="04xx xxx xxx" />
                </label>
              </div>
            </section>

            <section className="teacher-profile-section">
              <div className="teacher-profile-section-header">
                <div>
                  <span className="teacher-profile-kicker">Teaching</span>
                  <h2>Academic and tutoring details</h2>
                </div>
                <p>These fields describe what you can teach and what experience you already have.</p>
              </div>

              <div className="teacher-profile-grid teacher-profile-grid--two">
                <label className="teacher-profile-field">
                  <span>Qualification</span>
                  <input type="text" name="qualification" value={formData.qualification} onChange={handleChange} placeholder="Bachelor of Science" />
                </label>
                <label className="teacher-profile-field">
                  <span>ATAR score</span>
                  <input type="text" name="atar_score" value={formData.atar_score} onChange={handleChange} placeholder="99.95" />
                </label>
                <label className="teacher-profile-field teacher-profile-field--full">
                  <span>Academic awards</span>
                  <textarea name="academic_awards" value={formData.academic_awards} onChange={handleChange} rows="3" placeholder="Scholarships, awards, distinctions" />
                </label>
                <label className="teacher-profile-field teacher-profile-field--full">
                  <span>Teaching subjects</span>
                  <input type="text" name="teaching_subjects" value={formData.teaching_subjects} onChange={handleChange} placeholder="Mathematics, Chemistry, Physics" />
                </label>
                <label className="teacher-profile-toggle">
                  <input type="checkbox" name="tutoring_experience" checked={formData.tutoring_experience} onChange={handleChange} />
                  <span>I already have tutoring experience</span>
                </label>
                <label className="teacher-profile-field teacher-profile-field--full">
                  <span>Tutoring details</span>
                  <textarea name="tutoring_details" value={formData.tutoring_details} onChange={handleChange} rows="4" placeholder="What have you taught, for how long, and at what level?" />
                </label>
              </div>
            </section>

            <section className="teacher-profile-section">
              <div className="teacher-profile-section-header">
                <div>
                  <span className="teacher-profile-kicker">Work & Study</span>
                  <h2>Current commitments</h2>
                </div>
                <p>Availability decisions are easier when admins can see your work and study load clearly.</p>
              </div>

              <div className="teacher-profile-grid teacher-profile-grid--two">
                <label className="teacher-profile-toggle">
                  <input type="checkbox" name="currently_working" checked={formData.currently_working} onChange={handleChange} />
                  <span>I am currently working elsewhere</span>
                </label>
                <label className="teacher-profile-toggle">
                  <input type="checkbox" name="currently_studying" checked={formData.currently_studying} onChange={handleChange} />
                  <span>I am currently studying at university</span>
                </label>
                <label className="teacher-profile-field">
                  <span>Current job</span>
                  <input type="text" name="current_job" value={formData.current_job} onChange={handleChange} placeholder="Retail assistant" />
                </label>
                <label className="teacher-profile-field">
                  <span>Job duration</span>
                  <input type="text" name="current_job_duration" value={formData.current_job_duration} onChange={handleChange} placeholder="6 months" />
                </label>
                <label className="teacher-profile-field">
                  <span>Work hours per week</span>
                  <input type="number" min="0" name="current_job_hours" value={formData.current_job_hours} onChange={handleChange} placeholder="15" />
                </label>
                <label className="teacher-profile-field">
                  <span>University course</span>
                  <input type="text" name="university_course" value={formData.university_course} onChange={handleChange} placeholder="Bachelor of Engineering" />
                </label>
                <label className="teacher-profile-field">
                  <span>Study mode</span>
                  <select name="study_mode" value={formData.study_mode} onChange={handleChange}>
                    {STUDY_MODE_OPTIONS.map((option) => (
                      <option key={option.value || 'blank'} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="teacher-profile-field">
                  <span>Study year</span>
                  <input type="number" min="1" name="study_year" value={formData.study_year} onChange={handleChange} placeholder="2" />
                </label>
              </div>
            </section>

            <section className="teacher-profile-section">
              <div className="teacher-profile-section-header">
                <div>
                  <span className="teacher-profile-kicker">Availability</span>
                  <h2>Profile summary</h2>
                </div>
                <p>Give the team a concise summary of who you are and when you can teach.</p>
              </div>

              <div className="teacher-profile-grid teacher-profile-grid--two">
                <label className="teacher-profile-field teacher-profile-field--full">
                  <span>About you</span>
                  <textarea name="description" value={formData.description} onChange={handleChange} rows="5" placeholder="Short intro, teaching style, and strengths" />
                </label>
                <label className="teacher-profile-field teacher-profile-field--full">
                  <span>Available days</span>
                  <input type="text" name="available_days" value={formData.available_days} onChange={handleChange} placeholder="Monday, Wednesday, Saturday" />
                </label>
                <label className="teacher-profile-field">
                  <span>Max tutoring hours</span>
                  <input type="number" min="0" name="max_hours" value={formData.max_hours} onChange={handleChange} placeholder="12" />
                </label>
                <label className="teacher-profile-field">
                  <span>How did you hear about us?</span>
                  <input type="text" name="how_hear_about_us" value={formData.how_hear_about_us} onChange={handleChange} placeholder="Referral, social media, university" />
                </label>
              </div>
            </section>

            <div className="teacher-profile-actions">
              <button type="submit" className="teacher-profile-save" disabled={saving}>
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>

          <aside className="teacher-profile-sidebar">
            <section className="teacher-profile-side-card teacher-profile-side-card--accent">
              <span className="teacher-profile-kicker">At a glance</span>
              <h3>What admins see first</h3>
              <ul>
                <li>Your qualification and teaching subjects.</li>
                <li>Your current availability and weekly hour cap.</li>
                <li>Any tutoring experience and academic background.</li>
              </ul>
            </section>

            <section className="teacher-profile-side-card">
              <span className="teacher-profile-kicker">Current summary</span>
              <h3>Application snapshot</h3>
              <div className="teacher-profile-summary-row">
                <span>Status</span>
                <strong>
                  <span className={applicationStatus.badgeClassName}>{applicationStatus.label}</span>
                </strong>
              </div>
              <div className="teacher-profile-summary-row">
                <span>Interview</span>
                <strong>{teacher?.interview_completed ? 'Completed' : teacher?.interview_scheduled ? 'Scheduled' : 'Pending'}</strong>
              </div>
              <div className="teacher-profile-summary-row">
                <span>Subjects listed</span>
                <strong>{textToList(formData.teaching_subjects).length}</strong>
              </div>
              <div className="teacher-profile-summary-row">
                <span>Available days</span>
                <strong>{textToList(formData.available_days).length}</strong>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default TeacherProfile;