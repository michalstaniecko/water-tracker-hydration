# Water Tracker Hydration

Water Tracker Hydration is a React Native application built with Expo that helps users track their daily water intake and maintain proper hydration. The app runs smoothly on Android, iOS, and web browsers, leveraging modern technologies and tools for efficient development and an excellent user experience.

## Features

- Track daily water intake
- Asks new users for their daily goal
- Streak tracking
- JSON backup export and import
- Weekly and monthly statistics
- Home screen widgets
- Drinking reminders
- Error monitoring
- Localization support powered by `i18next`
- Smooth animations using `react-native-reanimated`
- Styling with TailwindCSS (`nativewind`)
- Google Mobile Ads integration
- Optimized for both tablets and mobile devices

## Tech Stack

- **React Native**: Framework for building cross-platform mobile apps.
- **Expo**: Platform and set of tools for developing React Native apps.
- **TypeScript**: Strongly typed language for enhanced code quality.
- **TailwindCSS**: Utility-first CSS framework (via `nativewind`).
- **Zustand**: Lightweight state management library.
- **React Navigation**: Navigation library for React Native apps.
- **React Native Reanimated**: Advanced animation library for smooth UI effects.
- **i18next**: Internationalization and localization library.
- **Google Mobile Ads**: Monetization and ad integration.

## Installation

1. Make sure you have [Node.js](https://nodejs.org/), [npm](https://www.npmjs.com/), and [Expo CLI](https://docs.expo.dev/get-started/installation/) installed:

   ```bash
   npm install -g expo-cli
   ```

2. Clone the repository:

   ```bash
   git clone https://github.com/michalstaniecko/water-tracker-hydration.git
   cd water-tracker-hydration
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Run the app:

   ```bash
   # Start the project with Expo Go
   npm start
   # Or run on a specific platform:
   npm run android
   npm run ios
   npm run web
   ```

## Project Structure

- `app.json` & `package.json` — Project and dependency configuration
- `scripts/` — Additional scripts (e.g., project reset)
- `assets/` — Icons, splash screens, images
- `stores/` — Zustand state management stores
- `components/` — Reusable UI components
- `i18n/` — Internationalization translations
- `docs/` — Documentation
  - [BACKUP.md](./docs/BACKUP.md) - JSON backup
  - [TESTING.md](./docs/TESTING.md) - Testing and CI/CD pipeline
  - [ANALYTICS.md](./docs/ANALYTICS.md) - Advanced analytics and monitoring

## Backup

Data is stored on the device only. From the Settings tab the user can export everything to a JSON file and import it back, for example on a new phone. See [docs/BACKUP.md](./docs/BACKUP.md).

## Analytics and Monitoring

Firebase Analytics and Crashlytics. See [docs/ANALYTICS.md](./docs/ANALYTICS.md).

## Useful Scripts

- `npm start` — Launch the Expo development server
- `npm run android` — Run the app on Android
- `npm run ios` — Run the app on iOS
- `npm run web` — Run the app in the browser
- `npm test` — Run unit and integration tests
- `npm run test:watch` — Run tests in watch mode
- `npm run test:coverage` — Run tests with coverage report
- `npm run lint` — Check code style and linting

## Testing and CI/CD

The project includes comprehensive testing and automated CI/CD pipelines:

- **Unit Tests**: Testing core utilities, services and stores
- **Integration Tests**: Testing complete workflows
- **GitHub Actions CI**: Automated linting, testing, and coverage reporting
- **100% Coverage**: For critical utility functions

For detailed information about testing and CI/CD, see [docs/TESTING.md](./docs/TESTING.md).

## License

This project is licensed under the MIT License.  
You are free to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the software, as long as the original copyright
and permission notice are included in all copies or substantial portions of the software.

See the [LICENSE](./LICENSE) file for more details.

---

Created by [michalstaniecko](https://github.com/michalstaniecko)
