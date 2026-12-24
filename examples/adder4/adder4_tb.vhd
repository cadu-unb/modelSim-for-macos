-- Testbench do somador: um componente separado, só com saídas.
-- Gera os estímulos (a, b, cin) que o DUT recebe; quem liga os dois é o top.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity adder4_tb is
  port (
    a, b : out std_logic_vector(3 downto 0);
    cin  : out std_logic
  );
end entity adder4_tb;

architecture stimulus of adder4_tb is
begin
  stim : process
  begin
    -- percorre todas as combinações: 2 x 16 x 16 = 512 casos, 10 ns cada
    for carry in 0 to 1 loop
      for i in 0 to 15 loop
        for j in 0 to 15 loop
          a <= std_logic_vector(to_unsigned(i, 4));
          b <= std_logic_vector(to_unsigned(j, 4));
          if carry = 1 then
            cin <= '1';
          else
            cin <= '0';
          end if;
          wait for 10 ns;
        end loop;
      end loop;
    end loop;
    report "Simulation finished" severity note;
    wait;
  end process;
end architecture stimulus;
