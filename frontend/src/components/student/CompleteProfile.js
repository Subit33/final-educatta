import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import CompleteProfileCSS from '../../styles/CompleteProfile.css';

const CompleteProfile = () => {
  const [formData, setFormData] = useState({
    // Personal Details
    date_of_birth: '',
    gender: '',
    home_address: '',
    academic_average: '',
    high_school_id: '',
    subjects: [],
    
    // Parent/Guardian Details
    parent_name: '',
    parent_phone: '',
    parent_email: '',
    
    // Availability
    availability_days: [],
    
    // About Me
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
    
    // Tags
    tags: [],
    
    // Academic Goals
    goal_atar: '',
    dream_university_career: '',
    school_awards_aiming: '',
    
    // Learning Style
    learning_style: '',
    previous_tutoring_experience: false,
    previous_tutoring_good: '',
    previous_tutoring_bad: '',
    previous_tutoring_location: ''
  });
  
  const [highSchools, setHighSchools] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    fetchHighSchools();
  }, []);

  const fetchHighSchools = async () => {
    try {
      const response = await api.get('/students/high-schools');
      setHighSchools(response.data);
    } catch (error) {
      console.error('Error fetching high schools:', error);
    }
  };

  const validateField = (name, value) => {
    const errors = { ...validationErrors };
    
    switch (name) {
      case 'parent_name':
        if (value && value.length > 100) {
          errors.parent_name = 'Parent name must be less than 100 characters';
        } else {
          delete errors.parent_name;
        }
        break;
      case 'parent_phone':
        if (value && value.length > 20) {
          errors.parent_phone = 'Parent phone must be less than 20 characters';
        } else {
          delete errors.parent_phone;
        }
        break;
      case 'parent_email':
        if (value && value.length > 100) {
          errors.parent_email = 'Parent email must be less than 100 characters';
        } else {
          delete errors.parent_email;
        }
        break;
      case 'home_address':
        if (value && value.length > 500) {
          errors.home_address = 'Home address must be less than 500 characters';
        } else {
          delete errors.home_address;
        }
        break;
      case 'passionate_about':
        if (value && value.length > 500) {
          errors.passionate_about = 'Passionate about must be less than 500 characters';
        } else {
          delete errors.passionate_about;
        }
        break;
      case 'favourite_subject':
        if (value && value.length > 100) {
          errors.favourite_subject = 'Favourite subject must be less than 100 characters';
        } else {
          delete errors.favourite_subject;
        }
        break;
      case 'sports_played':
        if (value && value.length > 100) {
          errors.sports_played = 'Sports played must be less than 100 characters';
        } else {
          delete errors.sports_played;
        }
        break;
      case 'favourite_movie_tv':
        if (value && value.length > 100) {
          errors.favourite_movie_tv = 'Favourite movie/TV must be less than 100 characters';
        } else {
          delete errors.favourite_movie_tv;
        }
        break;
      case 'dream_job':
        if (value && value.length > 100) {
          errors.dream_job = 'Dream job must be less than 100 characters';
        } else {
          delete errors.dream_job;
        }
        break;
      case 'proudest_achievement':
        if (value && value.length > 500) {
          errors.proudest_achievement = 'Proudest achievement must be less than 500 characters';
        } else {
          delete errors.proudest_achievement;
        }
        break;
      case 'fun_fact':
        if (value && value.length > 100) {
          errors.fun_fact = 'Fun fact must be less than 100 characters';
        } else {
          delete errors.fun_fact;
        }
        break;
      case 'pets':
        if (value && value.length > 100) {
          errors.pets = 'Pets must be less than 100 characters';
        } else {
          delete errors.pets;
        }
        break;
      case 'favourite_holiday':
        if (value && value.length > 100) {
          errors.favourite_holiday = 'Favourite holiday must be less than 100 characters';
        } else {
          delete errors.favourite_holiday;
        }
        break;
      case 'preferred_music_genre':
        if (value && value.length > 100) {
          errors.preferred_music_genre = 'Preferred music genre must be less than 100 characters';
        } else {
          delete errors.preferred_music_genre;
        }
        break;
      case 'siblings':
        if (value && value.length > 100) {
          errors.siblings = 'Siblings must be less than 100 characters';
        } else {
          delete errors.siblings;
        }
        break;
      case 'like_about_school':
        if (value && value.length > 500) {
          errors.like_about_school = 'Like about school must be less than 500 characters';
        } else {
          delete errors.like_about_school;
        }
        break;
      case 'free_time_activities':
        if (value && value.length > 500) {
          errors.free_time_activities = 'Free time activities must be less than 500 characters';
        } else {
          delete errors.free_time_activities;
        }
        break;
      case 'school_awards_aiming':
        if (value && value.length > 500) {
          errors.school_awards_aiming = 'School awards aiming must be less than 500 characters';
        } else {
          delete errors.school_awards_aiming;
        }
        break;
      case 'previous_tutoring_good':
        if (value && value.length > 500) {
          errors.previous_tutoring_good = 'Previous tutoring good must be less than 500 characters';
        } else {
          delete errors.previous_tutoring_good;
        }
        break;
      case 'previous_tutoring_bad':
        if (value && value.length > 500) {
          errors.previous_tutoring_bad = 'Previous tutoring bad must be less than 500 characters';
        } else {
          delete errors.previous_tutoring_bad;
        }
        break;
      case 'previous_tutoring_location':
        if (value && value.length > 100) {
          errors.previous_tutoring_location = 'Previous tutoring location must be less than 100 characters';
        } else {
          delete errors.previous_tutoring_location;
        }
        break;
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      if (name === 'subjects' || name === 'availability_days' || name === 'languages_spoken' || name === 'tags') {
        // Handle array fields
        if (checked) {
          setFormData(prev => ({
            ...prev,
            [name]: [...prev[name], value]
          }));
        } else {
          setFormData(prev => ({
            ...prev,
            [name]: prev[name].filter(item => item !== value)
          }));
        }
      } else {
        // Handle boolean fields
        setFormData(prev => ({
          ...prev,
          [name]: checked
        }));
      }
    } else {
      // Validate text fields
      validateField(name, value);
      
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate all fields
    let isValid = true;
    const allErrors = { ...validationErrors };
    
    // Check all text fields for length
    if (formData.parent_name && formData.parent_name.length > 100) {
      allErrors.parent_name = 'Parent name must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.parent_phone && formData.parent_phone.length > 20) {
      allErrors.parent_phone = 'Parent phone must be less than 20 characters';
      isValid = false;
    }
    
    if (formData.parent_email && formData.parent_email.length > 100) {
      allErrors.parent_email = 'Parent email must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.home_address && formData.home_address.length > 500) {
      allErrors.home_address = 'Home address must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.passionate_about && formData.passionate_about.length > 500) {
      allErrors.passionate_about = 'Passionate about must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.favourite_subject && formData.favourite_subject.length > 100) {
      allErrors.favourite_subject = 'Favourite subject must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.sports_played && formData.sports_played.length > 100) {
      allErrors.sports_played = 'Sports played must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.favourite_movie_tv && formData.favourite_movie_tv.length > 100) {
      allErrors.favourite_movie_tv = 'Favourite movie/TV must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.dream_job && formData.dream_job.length > 100) {
      allErrors.dream_job = 'Dream job must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.proudest_achievement && formData.proudest_achievement.length > 500) {
      allErrors.proudest_achievement = 'Proudest achievement must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.fun_fact && formData.fun_fact.length > 100) {
      allErrors.fun_fact = 'Fun fact must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.pets && formData.pets.length > 100) {
      allErrors.pets = 'Pets must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.favourite_holiday && formData.favourite_holiday.length > 100) {
      allErrors.favourite_holiday = 'Favourite holiday must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.preferred_music_genre && formData.preferred_music_genre.length > 100) {
      allErrors.preferred_music_genre = 'Preferred music genre must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.siblings && formData.siblings.length > 100) {
      allErrors.siblings = 'Siblings must be less than 100 characters';
      isValid = false;
    }
    
    if (formData.like_about_school && formData.like_about_school.length > 500) {
      allErrors.like_about_school = 'Like about school must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.free_time_activities && formData.free_time_activities.length > 500) {
      allErrors.free_time_activities = 'Free time activities must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.school_awards_aiming && formData.school_awards_aiming.length > 500) {
      allErrors.school_awards_aiming = 'School awards aiming must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.previous_tutoring_good && formData.previous_tutoring_good.length > 500) {
      allErrors.previous_tutoring_good = 'Previous tutoring good must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.previous_tutoring_bad && formData.previous_tutoring_bad.length > 500) {
      allErrors.previous_tutoring_bad = 'Previous tutoring bad must be less than 500 characters';
      isValid = false;
    }
    
    if (formData.previous_tutoring_location && formData.previous_tutoring_location.length > 100) {
      allErrors.previous_tutoring_location = 'Previous tutoring location must be less than 100 characters';
      isValid = false;
    }
    
    setValidationErrors(allErrors);
    
    if (!isValid) {
      return;
    }
    
    setLoading(true);
    try {
      await api.put('/students/profile', formData);
      
      localStorage.setItem('studentStatus', 'pending_approval');
      localStorage.setItem('profileCompleted', 'true');
      
      setProfileCompleted(true);
      setError('');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.errors) {
        setValidationErrors(err.response.data.errors);
      } else {
        setError(err.response?.data?.message || 'Failed to update profile');
      }
    } finally {
      setLoading(false);
    }
  };

  if (profileCompleted) {
    return (
      <div className="profile-completed">
        <h2>Profile Completed Successfully!</h2>
        <p>Your profile has been submitted for final approval.</p>
        <p>You will receive an email once your account is fully activated.</p>
        <button onClick={() => navigate('/dashboard')} className="primary-button">
          Go to Dashboard
        </button>
      </div>
    );
  }

  const renderFieldError = (fieldName) => {
    return validationErrors[fieldName] ? (
      <div className="field-error">{validationErrors[fieldName]}</div>
    ) : null;
  };

  const renderCharacterCount = (value, maxLength) => {
    return (
      <div className="character-count">
        {value ? value.length : 0}/{maxLength}
      </div>
    );
  };

  return (
    <div className="complete-profile">
      <h2>Complete Your Profile</h2>
      {error && <div className="error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        {/* Personal Details Section */}
        <div className="form-section">
          <h3>Personal Details</h3>
          
          <div className="form-group">
            <label>Date of Birth</label>
            <input 
              type="date" 
              name="date_of_birth" 
              value={formData.date_of_birth} 
              onChange={handleChange} 
              required 
            />
          </div>
          
          <div className="form-group">
            <label>Gender</label>
            <select name="gender" value={formData.gender} onChange={handleChange} required>
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Home Address</label>
            <textarea 
              name="home_address" 
              value={formData.home_address} 
              onChange={handleChange} 
              required
            />
            {renderCharacterCount(formData.home_address, 500)}
            {renderFieldError('home_address')}
          </div>
          
          <div className="form-group">
            <label>Which of the following describes you best?</label>
            <select name="academic_average" value={formData.academic_average} onChange={handleChange} required>
              <option value="">Select Average</option>
              <option value="<40%">&lt;40% averages</option>
              <option value="40-50%">40-50%</option>
              <option value="50-60%">50-60%</option>
              <option value="60-70%">60-70%</option>
              <option value="70-80%">70-80%</option>
              <option value="80-90%">80-90%</option>
              <option value="90-100%">90-100%</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Which high school do you attend?</label>
            <select name="high_school_id" value={formData.high_school_id} onChange={handleChange} required>
              <option value="">Select High School</option>
              {highSchools.map(school => (
                <option key={school.id} value={school.id}>{school.name}</option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label>What subjects do you do at school? (Select at least 4)</label>
            <div className="checkbox-group">
              {[
                'English', 'Mathematics', 'Chemistry', 'Physics', 'Biology', 
                'History', 'Geography', 'Economics', 'Business', 'Accounting',
                'Art', 'Music', 'Drama', 'Physical Education', 'Health',
                'Computer Science', 'Design and Technology', 'Languages', 'Psychology'
              ].map(subject => (
                <label key={subject} className="checkbox-label">
                  <input
                    type="checkbox"
                    name="subjects"
                    value={subject}
                    checked={formData.subjects.includes(subject)}
                    onChange={handleChange}
                  />
                  {subject}
                </label>
              ))}
            </div>
          </div>
        </div>
        
        {/* Parent/Guardian Details Section */}
        <div className="form-section">
          <h3>Parent/Guardian Details</h3>
          
          <div className="form-group">
            <label>Full Name</label>
            <input 
              type="text" 
              name="parent_name" 
              value={formData.parent_name} 
              onChange={handleChange} 
              required 
            />
            {renderCharacterCount(formData.parent_name, 100)}
            {renderFieldError('parent_name')}
          </div>
          
          <div className="form-group">
            <label>Phone Number</label>
            <input 
              type="text" 
              name="parent_phone" 
              value={formData.parent_phone} 
              onChange={handleChange} 
              required 
            />
            {renderCharacterCount(formData.parent_phone, 20)}
            {renderFieldError('parent_phone')}
          </div>
          
          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              name="parent_email" 
              value={formData.parent_email} 
              onChange={handleChange} 
              required 
            />
            {renderCharacterCount(formData.parent_email, 100)}
            {renderFieldError('parent_email')}
          </div>
        </div>
        
        {/* Availability Section */}
        <div className="form-section">
          <h3>Availability</h3>
          
          <div className="form-group">
            <label>Days available for tutoring</label>
            <div className="checkbox-group">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                <label key={day} className="checkbox-label">
                  <input
                    type="checkbox"
                    name="availability_days"
                    value={day}
                    checked={formData.availability_days.includes(day)}
                    onChange={handleChange}
                  />
                  {day}
                </label>
              ))}
            </div>
          </div>
        </div>
        
        {/* About Me Section */}
        <div className="form-section">
          <h3>About Me</h3>
          
          <div className="form-group">
            <label>What are you passionate about?</label>
            <textarea 
              name="passionate_about" 
              value={formData.passionate_about} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.passionate_about, 500)}
            {renderFieldError('passionate_about')}
          </div>
          
          <div className="form-group">
            <label>What is your favourite subject at school?</label>
            <input 
              type="text" 
              name="favourite_subject" 
              value={formData.favourite_subject} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.favourite_subject, 100)}
            {renderFieldError('favourite_subject')}
          </div>
          
          <div className="form-group">
            <label>What sports do you play?</label>
            <input 
              type="text" 
              name="sports_played" 
              value={formData.sports_played} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.sports_played, 100)}
            {renderFieldError('sports_played')}
          </div>
          
          <div className="form-group">
            <label>What is your favourite movie or TV show?</label>
            <input 
              type="text" 
              name="favourite_movie_tv" 
              value={formData.favourite_movie_tv} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.favourite_movie_tv, 100)}
            {renderFieldError('favourite_movie_tv')}
          </div>
          
          <div className="form-group">
            <label>What is your dream job?</label>
            <input 
              type="text" 
              name="dream_job" 
              value={formData.dream_job} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.dream_job, 100)}
            {renderFieldError('dream_job')}
          </div>
          
          <div className="form-group">
            <label>What is your proudest achievement?</label>
            <textarea 
              name="proudest_achievement" 
              value={formData.proudest_achievement} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.proudest_achievement, 500)}
            {renderFieldError('proudest_achievement')}
          </div>
          
          <div className="form-group">
            <label>What languages do you speak?</label>
            <div className="checkbox-group">
              {['English', 'Mandarin', 'Cantonese', 'Hindi', 'Spanish', 'French', 'German', 'Italian', 'Japanese', 'Korean', 'Arabic', 'Other'].map(language => (
                <label key={language} className="checkbox-label">
                  <input
                    type="checkbox"
                    name="languages_spoken"
                    value={language}
                    checked={formData.languages_spoken.includes(language)}
                    onChange={handleChange}
                  />
                  {language}
                </label>
              ))}
            </div>
          </div>
          
          <div className="form-group">
            <label>What is a fun fact about you?</label>
            <input 
              type="text" 
              name="fun_fact" 
              value={formData.fun_fact} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.fun_fact, 100)}
            {renderFieldError('fun_fact')}
          </div>
          
          <div className="form-group">
            <label>Do you have any pets?</label>
            <input 
              type="text" 
              name="pets" 
              value={formData.pets} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.pets, 100)}
            {renderFieldError('pets')}
          </div>
          
          <div className="form-group">
            <label>What is your favourite holiday destination?</label>
            <input 
              type="text" 
              name="favourite_holiday" 
              value={formData.favourite_holiday} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.favourite_holiday, 100)}
            {renderFieldError('favourite_holiday')}
          </div>
          
          <div className="form-group">
            <label>What is your preferred music genre?</label>
            <input 
              type="text" 
              name="preferred_music_genre" 
              value={formData.preferred_music_genre} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.preferred_music_genre, 100)}
            {renderFieldError('preferred_music_genre')}
          </div>
          
          <div className="form-group">
            <label>Do you have any siblings?</label>
            <input 
              type="text" 
              name="siblings" 
              value={formData.siblings} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.siblings, 100)}
            {renderFieldError('siblings')}
          </div>
          
          <div className="form-group">
            <label>What do you like about school?</label>
            <textarea 
              name="like_about_school" 
              value={formData.like_about_school} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.like_about_school, 500)}
            {renderFieldError('like_about_school')}
          </div>
          
          <div className="form-group">
            <label>What activities do you do in your free time?</label>
            <textarea 
              name="free_time_activities" 
              value={formData.free_time_activities} 
              onChange={handleChange} 
            />
            {renderCharacterCount(formData.free_time_activities, 500)}
            {renderFieldError('free_time_activities')}
          </div>
          
          <div className="form-group">
            <label>Do you have a job?</label>
            <label className="switch">
              <input 
                type="checkbox" 
                name="has_job" 
                checked={formData.has_job} 
                onChange={handleChange} 
              />
              <span className="slider"></span>
            </label>
          </div>
        </div>
        
        {/* Tags Section */}
        <div className="form-section">
          <h3>Choose tags that best describe you</h3>
          
          <div className="checkbox-group">
            {[
              'enthusiastic', 'hard working', 'tired', 'quick learner', 
              'creative', 'analytical', 'organized', 'friendly', 
              'shy', 'outgoing', 'curious', 'determined'
            ].map(tag => (
              <label key={tag} className="checkbox-label">
                <input
                  type="checkbox"
                  name="tags"
                  value={tag}
                  checked={formData.tags.includes(tag)}
                  onChange={handleChange}
                />
                {tag}
              </label>
            ))}
          </div>
        </div>
        
        {/* Academic Goals Section */}
        <div className="form-section">
          <h3>Academic Goals</h3>
          
          <div className="form-group">
            <label>What is your goal ATAR?</label>
            <input 
              type="number" 
              name="goal_atar" 
              value={formData.goal_atar} 
              onChange={handleChange} 
              min="50" 
              max="99.95" 
              step="0.05"
              placeholder="e.g., 85.00"
            />
          </div>
          
          <div className="form-group">
            <label>What is your dream university/career?</label>
            <select name="dream_university_career" value={formData.dream_university_career} onChange={handleChange}>
              <option value="">Select</option>
              <option value="Medicine">Medicine</option>
              <option value="Law">Law</option>
              <option value="Engineering">Engineering</option>
              <option value="Business">Business</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Teaching">Teaching</option>
              <option value="Nursing">Nursing</option>
              <option value="Psychology">Psychology</option>
              <option value="Arts/Humanities">Arts/Humanities</option>
              <option value="Science">Science</option>
              <option value="Other">Other</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Are there any school awards you are aiming for?</label>
            <textarea 
              name="school_awards_aiming" 
              value={formData.school_awards_aiming} 
              onChange={handleChange} 
              placeholder="e.g., DUX, high distinction, course awards"
            />
            {renderCharacterCount(formData.school_awards_aiming, 500)}
            {renderFieldError('school_awards_aiming')}
          </div>
        </div>
        
        {/* Learning Style Section */}
        <div className="form-section">
          <h3>Learning Style</h3>
          
          <div className="form-group">
            <label>How do you learn best?</label>
            <select name="learning_style" value={formData.learning_style} onChange={handleChange}>
              <option value="">Select</option>
              <option value="I learn visually">I learn visually</option>
              <option value="I learn with good explanations">I learn with good explanations</option>
              <option value="I learn by doing">I learn by doing</option>
              <option value="I learn by memorising">I learn by memorising</option>
              <option value="I learn by all methods">I learn by all methods</option>
              <option value="I dont know how i learn best">I don't know how I learn best</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Do you have any previous tutoring experience?</label>
            <label className="switch">
              <input 
                type="checkbox" 
                name="previous_tutoring_experience" 
                checked={formData.previous_tutoring_experience} 
                onChange={handleChange} 
              />
              <span className="slider"></span>
            </label>
          </div>
          
          {formData.previous_tutoring_experience && (
            <>
              <div className="form-group">
                <label>What was good about your previous tutoring?</label>
                <textarea 
                  name="previous_tutoring_good" 
                  value={formData.previous_tutoring_good} 
                  onChange={handleChange} 
                />
                {renderCharacterCount(formData.previous_tutoring_good, 500)}
                {renderFieldError('previous_tutoring_good')}
              </div>
              
              <div className="form-group">
                <label>What was bad about your previous tutoring?</label>
                <textarea 
                  name="previous_tutoring_bad" 
                  value={formData.previous_tutoring_bad} 
                  onChange={handleChange} 
                />
                {renderCharacterCount(formData.previous_tutoring_bad, 500)}
                {renderFieldError('previous_tutoring_bad')}
              </div>
              
              <div className="form-group">
                <label>Where was your previous tutoring?</label>
                <input 
                  type="text" 
                  name="previous_tutoring_location" 
                  value={formData.previous_tutoring_location} 
                  onChange={handleChange} 
                />
                {renderCharacterCount(formData.previous_tutoring_location, 100)}
                {renderFieldError('previous_tutoring_location')}
              </div>
            </>
          )}
        </div>
        
        <button type="submit" disabled={loading} className="submit-button">
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
};

export default CompleteProfile;