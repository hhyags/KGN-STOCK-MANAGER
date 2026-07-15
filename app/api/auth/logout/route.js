import { logoutUser } from '../../../../lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request) {
  await logoutUser();
  
  // Redirect back to login
  const url = request.nextUrl.clone();
  url.pathname = '/login';
  return NextResponse.redirect(url, 303);
}
