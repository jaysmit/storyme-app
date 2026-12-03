-- Give new users 2 free tokens on signup (down from 5)
-- Enough for 1 character illustration + 1 test generation

-- Change default tokens for new profiles
ALTER TABLE profiles ALTER COLUMN tokens SET DEFAULT 2;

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
    2  -- Free signup tokens
  );
  RETURN NEW;
END;
$$;

-- Note: Existing users keep their current token balances
