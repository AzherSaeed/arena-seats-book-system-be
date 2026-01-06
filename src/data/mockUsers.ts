import { User } from '../types';

export const mockUsers: Record<number, User> = {
  1: { id: 1, name: 'John Doe', email: 'john@example.com' },
  2: { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
  3: { id: 3, name: 'Alice Johnson', email: 'alice@example.com' },
};

// Simulate database storage (in a real app, this would be a database)
let userDatabase: Record<number, User> = { ...mockUsers };
let nextId = 4;

export function getUserFromDatabase(id: number): User | null {
  return userDatabase[id] || null;
}

export function addUserToDatabase(user: Omit<User, 'id'>): User {
  const newUser: User = {
    id: nextId++,
    ...user,
  };
  userDatabase[newUser.id] = newUser;
  return newUser;
}

export function getAllUsersFromDatabase(): User[] {
  return Object.values(userDatabase);
}

