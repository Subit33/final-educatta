import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/StudentProfile.css';

const STATUS_LABELS = {
  pending: 'Pending',
  interview_scheduled: 'Interview scheduled',
  interview_completed: 'Interview completed',
  trial: 'Trial active',
  pending_approval: 'Pending approval',
  payment_pending: 'Payment pending',
  paid: 'Paid',
  active: 'Active',
  trial_expired: 'Trial expired',
  inactive: 'Inactive'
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

const formatList = (value) => {
  if (Array.isArray(value)) {
    return value.length ? value.join(', ') : 'Not added yet';
  }

  return value || 'Not added yet';
};

const getStatusMeta = (statusValue) => {
  const normalizedStatus = String(statusValue || 'pending').toLowerCase();
  return {
    label: STATUS_LABELS[normalizedStatus] || normalizedStatus.replace(/_/g, ' '),
    className: `student-profile-status-badge status-${normalizedStatus.replace(/_/g, '-')}`
  };
};

const StudentProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [student, setStudent] = useState(null);
  const [highSchoolName, setHighSchoolName] = useState('Not selected yet');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pictureUploading, setPictureUploading] = useState(false);
  const [pictureMessage, setPictureMessage] = useState('');
  const [pictureError, setPictureError] = useState('');

  useEffect(() => {
    const fetchStudentProfile = async () => {
      try {
        const [studentResponse, highSchoolsResponse] = await Promise.all([
          api.get('/students/me'),
          api.get('/students/high-schools')
        ]);

        setStudent(studentResponse.data);

        const selectedHighSchool = highSchoolsResponse.data.find(
          (school) => String(school.id) === String(studentResponse.data.high_school_id)
        );

        setHighSchoolName(selectedHighSchool?.name || 'Not selected yet');
      } catch (fetchError) {
        console.error('Error fetching student profile:', fetchError);
        setError('Failed to load your account page. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchStudentProfile();
  }, []);

  const profileCompletion = useMemo(() => {
    if (!student) {
      return { completed: 0, total: 6, percent: 0 };
    }

    const completed = [
      student.home_address,
      student.academic_average,
      student.parent_name,
      student.parent_email,
      Array.isArray(student.subjects) && student.subjects.length,
      Array.isArray(student.availability_days) && student.availability_days.length
    ].filter(Boolean).length;

    return {
      completed,
      total: 6,
      percent: Math.round((completed / 6) * 100)
    };
  }, [student]);

  const handleProfilePictureChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setPictureUploading(true);
    setPictureMessage('');
    setPictureError('');

    try {
      const formData = new FormData();
      formData.append('profilePicture', file);

      const response = await api.post('/students/profile-picture', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setStudent((current) => ({
        ...current,
        profile_picture: response.data.user.profile_picture
      }));
      updateUser({ profile_picture: response.data.user.profile_picture });
      setPictureMessage('Profile picture updated successfully.');
    } catch (uploadError) {
      console.error('Error uploading student profile picture:', uploadError);
      setPictureError(uploadError.response?.data?.message || 'Failed to upload profile picture.');
    } finally {
      setPictureUploading(false);
      event.target.value = '';
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="student-profile-page">
        <div className="student-profile-shell">
          <div className="student-profile-error">{error}</div>
        </div>
      </div>
    );
  }

  const statusMeta = getStatusMeta(student?.sign_up_status);
  const profilePictureUrl = resolveAssetUrl(student?.profile_picture || user?.profile_picture);
  const initials = `${student?.first_name?.charAt(0) || user?.first_name?.charAt(0) || 'S'}${student?.last_name?.charAt(0) || user?.last_name?.charAt(0) || ''}`;

  return (
    <div className="student-profile-page">
      <div className="student-profile-shell">
        <section className="student-profile-hero">
          <div className="student-profile-hero-copy">
            <span className="student-profile-eyebrow">Student Account</span>
            <h1>Your profile, onboarding, and support details in one place.</h1>
            <p>Review the information your tutors and admin team use throughout onboarding, matching, and support.</p>

            <div className="student-profile-picture-panel">
              <div className="student-profile-picture-frame">
                {profilePictureUrl ? (
                  <img src={profilePictureUrl} alt={`${student?.first_name || user?.first_name || 'Student'} ${student?.last_name || user?.last_name || ''}`.trim()} className="student-profile-picture-image" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="student-profile-picture-copy">
                <strong>Profile picture</strong>
                <p>Upload a photo so your account feels complete and is easier for staff to identify.</p>
                <label className="student-profile-picture-button">
                  <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={handleProfilePictureChange} disabled={pictureUploading} />
                  {pictureUploading ? 'Uploading...' : 'Upload picture'}
                </label>
                {(pictureError || pictureMessage) && (
                  <div className={`student-profile-inline-banner ${pictureError ? 'error' : 'success'}`}>
                    {pictureError || pictureMessage}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="student-profile-hero-card">
            <div className="student-profile-stat">
              <span>Account status</span>
              <strong><span className={statusMeta.className}>{statusMeta.label}</span></strong>
            </div>
            <div className="student-profile-stat">
              <span>Profile completion</span>
              <strong>{profileCompletion.percent}%</strong>
            </div>
            <div className="student-profile-stat">
              <span>Current path</span>
              <strong>{student?.requires_payment ? 'Payment required' : student?.has_scheduled_second_interview ? 'Second interview booked' : 'Profile active'}</strong>
            </div>
          </div>
        </section>

        <div className="student-profile-layout">
          <main className="student-profile-main-card">
            <section className="student-profile-section">
              <div className="student-profile-section-header">
                <div>
                  <span className="student-profile-kicker">Basics</span>
                  <h2>Personal details</h2>
                </div>
                <p>These are the core details attached to your student account.</p>
              </div>

              <div className="student-profile-grid">
                <div className="student-profile-detail"><span>Name</span><strong>{`${student?.first_name || ''} ${student?.last_name || ''}`.trim() || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Email</span><strong>{student?.email || user?.email || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Student ID</span><strong>{student?.student_id || 'Not assigned yet'}</strong></div>
                <div className="student-profile-detail"><span>Date of birth</span><strong>{student?.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Gender</span><strong>{student?.gender || 'Not added yet'}</strong></div>
                <div className="student-profile-detail student-profile-detail-wide"><span>Home address</span><strong>{student?.home_address || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>High school</span><strong>{highSchoolName}</strong></div>
                <div className="student-profile-detail"><span>Academic average</span><strong>{student?.academic_average || 'Not added yet'}</strong></div>
              </div>
            </section>

            <section className="student-profile-section">
              <div className="student-profile-section-header">
                <div>
                  <span className="student-profile-kicker">Learning</span>
                  <h2>Subjects and goals</h2>
                </div>
                <p>Your study focus, ambitions, and tutoring preferences.</p>
              </div>

              <div className="student-profile-grid">
                <div className="student-profile-detail student-profile-detail-wide"><span>Subjects</span><strong>{formatList(student?.subjects)}</strong></div>
                <div className="student-profile-detail student-profile-detail-wide"><span>Availability</span><strong>{formatList(student?.availability_days)}</strong></div>
                <div className="student-profile-detail"><span>Goal ATAR</span><strong>{student?.goal_atar || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Dream pathway</span><strong>{student?.dream_university_career || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Learning style</span><strong>{student?.learning_style || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Favourite subject</span><strong>{student?.favourite_subject || 'Not added yet'}</strong></div>
                <div className="student-profile-detail student-profile-detail-wide"><span>Languages spoken</span><strong>{formatList(student?.languages_spoken)}</strong></div>
              </div>
            </section>

            <section className="student-profile-section">
              <div className="student-profile-section-header">
                <div>
                  <span className="student-profile-kicker">Support</span>
                  <h2>Parent or guardian</h2>
                </div>
                <p>These are the support contacts used for scheduling and coordination.</p>
              </div>

              <div className="student-profile-grid">
                <div className="student-profile-detail"><span>Name</span><strong>{student?.parent_name || 'Not added yet'}</strong></div>
                <div className="student-profile-detail"><span>Phone</span><strong>{student?.parent_phone || 'Not added yet'}</strong></div>
                <div className="student-profile-detail student-profile-detail-wide"><span>Email</span><strong>{student?.parent_email || 'Not added yet'}</strong></div>
              </div>
            </section>

            <section className="student-profile-section">
              <div className="student-profile-actions">
                <button className="student-profile-primary" onClick={() => navigate('/student/complete-profile')}>Edit full profile</button>
                {student?.sign_up_status === 'payment_pending' ? (
                  <button className="student-profile-secondary" onClick={() => navigate('/student/payment')}>Continue to payment</button>
                ) : null}
                {student?.sign_up_status === 'trial' && !student?.has_scheduled_second_interview ? (
                  <button className="student-profile-secondary" onClick={() => navigate('/student/book-second-interview')}>Book second interview</button>
                ) : null}
              </div>
            </section>
          </main>

          <aside className="student-profile-sidebar">
            <section className="student-profile-side-card student-profile-side-card--accent">
              <span className="student-profile-kicker">Account snapshot</span>
              <h3>What this page helps with</h3>
              <ul>
                <li>Check whether your onboarding details are complete.</li>
                <li>Review contact, school, and guardian information quickly.</li>
                <li>Jump straight into profile edits, payment, or interview steps.</li>
              </ul>
            </section>

            <section className="student-profile-side-card">
              <span className="student-profile-kicker">Right now</span>
              <h3>Progress summary</h3>
              <div className="student-profile-summary-row"><span>Status</span><strong><span className={statusMeta.className}>{statusMeta.label}</span></strong></div>
              <div className="student-profile-summary-row"><span>Subjects listed</span><strong>{Array.isArray(student?.subjects) ? student.subjects.length : 0}</strong></div>
              <div className="student-profile-summary-row"><span>Days available</span><strong>{Array.isArray(student?.availability_days) ? student.availability_days.length : 0}</strong></div>
              <div className="student-profile-summary-row"><span>Guardian set</span><strong>{student?.parent_name ? 'Yes' : 'No'}</strong></div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;