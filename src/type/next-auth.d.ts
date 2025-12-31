import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      fullName: string;
      username: string;
      role: string;
    };
  }

  interface User {
    id: string;
    email: string;
    role: string;
    username: string;
    fullName: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    email: string;
    role: string;
    username: string;
    fullName: string;
  }
}

