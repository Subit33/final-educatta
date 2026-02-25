const axios = require('axios');

class CalendlyService {
  constructor() {
    this.token = process.env.CALENDLY_TOKEN;
    this.eventUri = 'https://calendly.com/arynqis33/30min';
    this.apiBase = 'https://api.calendly.com';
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
      
      // Extract the event UUID from the URI
      // The eventUri might be in format like: https://calendly.com/events/AAAAAAAAAAAAAAAA
      // or https://api.calendly.com/scheduled_events/AAAAAAAAAAAAAAAA
      let eventUuid;
      
      if (eventUri.includes('calendly.com/events/')) {
        eventUuid = eventUri.split('calendly.com/events/')[1];
      } else if (eventUri.includes('scheduled_events/')) {
        eventUuid = eventUri.split('scheduled_events/')[1];
      } else {
        // Try to extract the last part as the UUID
        eventUuid = eventUri.split('/').pop();
      }
      
      console.log('Extracted event UUID:', eventUuid);
      
      // If we can't extract a proper UUID, return fallback data
      if (!eventUuid || eventUuid.length < 10) {
        console.log('Could not extract valid UUID, using fallback data');
        return {
          start_time: new Date().toISOString(),
          end_time: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes from now
          uri: eventUri
        };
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
      
      // Return a fallback object if API call fails
      return {
        start_time: new Date().toISOString(),
        end_time: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes from now
        uri: eventUri
      };
    }
  }
}

module.exports = new CalendlyService();