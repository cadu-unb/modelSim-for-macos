-- Top: só chama e conecta os componentes. Aqui estão o testbench, que gera
-- os estímulos, e o DUT (device under test), que os recebe.
-- É esta entidade que se escolhe como Top para simular.
library ieee;
use ieee.std_logic_1164.all;

entity top is
end entity top;

architecture structural of top is
  signal a, b : std_logic_vector(3 downto 0);
  signal cin  : std_logic;
  signal s    : std_logic_vector(3 downto 0);
  signal cout : std_logic;
begin
  tb : entity work.adder4_tb
    port map (a => a, b => b, cin => cin);

  dut : entity work.adder4
    port map (a => a, b => b, cin => cin, s => s, cout => cout);
end architecture structural;
