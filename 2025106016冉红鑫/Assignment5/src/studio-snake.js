// Gameplay adapted from the supplied 贪吃蛇.html.
window.Alpine.snake = function snakeGame(canvas, change) {

    const ctx = canvas.getContext("2d");

    const gridSize = 20;
    const tile = canvas.width / gridSize;

    let snake = [{ x: 10, y: 10 }];
    let direction = { x: 0, y: -1 };
    let food = randomFood();
    let gameOver = false;
    let running = false, score = 0, nextDirection = direction;

    function randomFood() {
      return {
        x: Math.floor(Math.random() * gridSize),
        y: Math.floor(Math.random() * gridSize)
      };
    }

    function turn(key) {
      if (!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(key)) return false;
      if (gameOver) resetGame();
      running = true;
      change(true, score);

      switch (key) {
        case "ArrowUp": if (direction.y !== 1) nextDirection = { x: 0, y: -1 }; break;
        case "ArrowDown": if (direction.y !== -1) nextDirection = { x: 0, y: 1 }; break;
        case "ArrowLeft": if (direction.x !== 1) nextDirection = { x: -1, y: 0 }; break;
        case "ArrowRight": if (direction.x !== -1) nextDirection = { x: 1, y: 0 }; break;
      }

      return true;
    }

    function gameLoop() {
      if (gameOver || !running) return;
      direction = nextDirection;

      const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
      };

      if (
        head.x < 0 || head.y < 0 ||
        head.x >= gridSize || head.y >= gridSize ||
        snake.some(s => s.x === head.x && s.y === head.y)
      ) {
        gameOver = true;
        change("end", score);
        return;
      }

      snake.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        score++;
        change(true, score);
        do { food = randomFood(); } while (snake.some(s => s.x === food.x && s.y === food.y) && snake.length < gridSize * gridSize);
      } else {
        snake.pop();
      }

      draw();
    }

    function draw() {
      ctx.fillStyle = "#162a27";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#aace8e";
      snake.forEach(s => {
        ctx.fillRect(s.x * tile, s.y * tile, tile - 1, tile - 1);
      });

      ctx.fillStyle = "#e6a26d";
      ctx.fillRect(food.x * tile, food.y * tile, tile - 1, tile - 1);
    }

    function resetGame() {
      snake = [{ x: 10, y: 10 }];
      direction = { x: 0, y: -1 };
      food = randomFood();
      gameOver = false;
      running = false;
      score = 0;
      nextDirection = direction;
      draw();
      change(false, 0);
    }

    draw();
    const timer = setInterval(gameLoop, 150);
    return {turn, reset:resetGame, dispose:()=>clearInterval(timer)};
};
