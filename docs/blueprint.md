# **App Name**: VamO Ride

## Core Features:

- User Authentication: Secure user authentication using Firebase Auth, supporting passenger, driver, and admin roles.
- Ride Request and Matching: Passengers can request a ride and the system will find a driver based on proximity and score, implementing a sequential search with an 8-second timeout.
- Real-time Ride Tracking: Track the ride in real-time on a map, showing the driver's location and ETA.
- Fare Calculation: Calculate the fare based on distance, duration, and service type, using a Cloud Function to ensure accuracy and prevent tampering.
- Promotions and Bonuses: Apply promotions and bonuses (e.g., first ride free, discount percentages) with backend validation and usage restrictions.
- Driver Status Management: Drivers can set their status to online or offline, indicating their availability for new ride requests.
- Admin Dashboard: A web-based admin dashboard for managing users, drivers, rides, fares, promotions, and viewing statistics.

## Style Guidelines:

- Primary color: Black (#0B0B0B) for a premium and modern look.
- Secondary color: Yellow (#FFD400) to highlight key elements and calls to action.
- Background color: Dark gray (#1A1A1A) for a minimalist and dark-themed interface.
- Titles: 'Inter' (sans-serif) / 'Poppins' (sans-serif) in bold for clear, modern headings.
- Body text: 'Inter' (sans-serif) in regular weight for easy readability.
- Minimalist design with a focus on clear, intuitive navigation, similar to Uber/Cabify.
- Use a set of consistent icons to represent key actions and information in the app.