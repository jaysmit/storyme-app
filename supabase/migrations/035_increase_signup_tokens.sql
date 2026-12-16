-- Increase free signup tokens to 15 for alpha launch
-- Breakdown: ~5 for crew/caricature generations, ~10 for book pages
-- This allows new users to create a full book and share before paying

-- Change default tokens for new profiles
ALTER TABLE profiles ALTER COLUMN tokens SET DEFAULT 15;

-- Update the trigger to explicitly set tokens for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, tokens)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    15  -- Free signup tokens (5 for crew + 10 for pages)
  );
  RETURN NEW;
END;
$$;

-- Note: Existing users keep their current token balances
