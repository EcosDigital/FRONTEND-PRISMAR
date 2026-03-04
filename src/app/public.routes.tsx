import { Route } from "react-router-dom";

import HomePage from '../modules/public/home/homePage'
import OnBoardingPage from '../modules/public/onboarding/onboarding'
import LoginPage from "../modules/public/auth/LoginPage";
import NotFoundPage from "../modules/public/404";

const PublicRoutes = () => {
  return (
    <Route>
      <Route path="/" element={<HomePage />} />
      <Route path="/onboarding" element={<OnBoardingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/404" element={<NotFoundPage />} />
    </Route>
  );
};

export default PublicRoutes;