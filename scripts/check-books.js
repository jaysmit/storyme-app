const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkBooks() {
  // Find user by email
  const { data: users } = await supabase.auth.admin.listUsers();
  const user = users.users.find(u => u.email === 'jake_smidders@hotmail.com');

  if (!user) {
    console.log('User not found');
    return;
  }

  console.log('User ID:', user.id);

  // Get all books for this user
  const { data: books, error } = await supabase
    .from('books')
    .select('id, status, created_at, metadata, preview_pages')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('\nTotal books:', books.length);
  books.forEach(b => {
    const title = b.metadata?.bookTitle || b.metadata?.storySlug || 'Untitled';
    const isCustom = b.metadata?.isCustomStory ? 'Custom' : 'Template';
    const pageCount = b.preview_pages?.length || 0;
    console.log('- [' + b.status + '] ' + title + ' (' + isCustom + ', ' + pageCount + ' pages) - ' + b.id.slice(0,8));
  });
}

checkBooks();
