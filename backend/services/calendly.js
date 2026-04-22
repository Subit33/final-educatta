const axios = require('axios');

class CalendlyService {
  constructor() {
    this.token = process.env.CALENDLY_TOKEN;
    this.eventUri = 'https://calendly.com/arynqis33/30min';
    this.apiBase = 'https://api.calendly.com';
    this._userUri = null; // cached host URI
  }

  // Get scheduled events for a user
  async getScheduledEvents(email) {
    try {
      // First, get the user UUID by email
      const userResponse = await axios.get(`${this.apiBase}/users`, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        },
        params: {
          email: email
        }
      });

      if (userResponse.data.collection.length === 0) {
        throw new Error('User not found');
      }

      const userUuid = userResponse.data.collection[0].uri;

      // Get scheduled events for the user
      const eventsResponse = await axios.get(`${this.apiBase}/scheduled_events`, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        },
        params: {
          user: userUuid
        }
      });

      return eventsResponse.data.collection;
    } catch (error) {
      console.error('Error fetching Calendly events:', error);
      throw error;
    }
  }

  // Get event details by URI - Fixed version
  async getEventByUri(eventUri) {
    try {
      console.log('Getting event details for URI:', eventUri);
      
      let eventUuid;
      
      if (eventUri.includes('calendly.com/events/')) {
        eventUuid = eventUri.split('calendly.com/events/')[1];
      } else if (eventUri.includes('scheduled_events/')) {
        eventUuid = eventUri.split('scheduled_events/')[1];
      } else {
        eventUuid = eventUri.split('/').pop();
      }
      
      console.log('Extracted event UUID:', eventUuid);
      
      if (!eventUuid || eventUuid.length < 10) {
        throw new Error(`Could not extract valid UUID from event URI: ${eventUri}`);
      }
      
      const response = await axios.get(`${this.apiBase}/scheduled_events/${eventUuid}`, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Calendly event response:', response.data.resource);
      return response.data.resource;
    } catch (error) {
      console.error('Error fetching Calendly event:', error);
      console.error('Event URI was:', eventUri);
      throw error;
    }
  }

  // Get the host (organization) user URI — cached after first call
  async getUserUri() {
    if (this._userUri) return this._userUri;
    const response = await axios.get(`${this.apiBase}/users/me`, {
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      }
    });
    this._userUri = response.data.resource.uri;
    return this._userUri;
  }

  // Get all active scheduled events where inviteeEmail is an attendee
  async getActiveEventsForInvitee(inviteeEmail) {
    const userUri = await this.getUserUri();
    const response = await axios.get(`${this.apiBase}/scheduled_events`, {
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      },
      params: {
        user: userUri,
        status: 'active',
        invitee_email: inviteeEmail,
        sort: 'start_time:asc',
        count: 5
      }
    });
    return response.data.collection || [];
  }
}

module.exports = new CalendlyService();