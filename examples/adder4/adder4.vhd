-- Somador de 4 bits feito com quatro somadores completos em cascata:
-- o "vai um" (carry) de cada bit entra no bit seguinte.
library ieee;
use ieee.std_logic_1164.all;

entity adder4 is
  port (
    a, b : in  std_logic_vector(3 downto 0);
    cin  : in  std_logic;
    s    : out std_logic_vector(3 downto 0);
    cout : out std_logic
  );
end entity adder4;

architecture structural of adder4 is
  -- c(0) é o carry de entrada; c(4) é o carry de saída
  signal c : std_logic_vector(4 downto 0);
begin
  c(0) <= cin;

  fa0 : entity work.full_adder port map (a => a(0), b => b(0), cin => c(0), s => s(0), cout => c(1));
  fa1 : entity work.full_adder port map (a => a(1), b => b(1), cin => c(1), s => s(1), cout => c(2));
  fa2 : entity work.full_adder port map (a => a(2), b => b(2), cin => c(2), s => s(2), cout => c(3));
  fa3 : entity work.full_adder port map (a => a(3), b => b(3), cin => c(3), s => s(3), cout => c(4));

  cout <= c(4);
end architecture structural;
