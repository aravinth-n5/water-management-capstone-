import React from 'react';
import authService from '../services/authService';
import UserDashboard from '../components/UserDashboard.jsx';
import ConsumerList from '../components/ConsumerList'; // .js is fine if no .jsx exists
import Layout from '../components/Layout.jsx';

function ConsumersPage() {
  const user = authService.getUser();
  const isAdmin = user?.role === 'ROLE_ADMIN';

  if (isAdmin) {
    return (
      <Layout>
        <ConsumerList />
      </Layout>
    );
  }

  return <UserDashboard />;
}

export default ConsumersPage;