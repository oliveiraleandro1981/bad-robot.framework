//+------------------------------------------------------------------+
//|                                                    SnakeGame.mq5 |
//|                                      Copyright 2024, Your Name |
//|                                       https://www.example.com |
//+------------------------------------------------------------------+
#property copyright "Copyright 2024, Your Name"
#property link      "https://www.example.com"
#property version   "1.00"
#property script_show_inputs

#include <Canvas\Canvas.mqh>

// --- enums
enum ENUM_DIRECTION
  {
   UP,
   DOWN,
   LEFT,
   RIGHT
  };

// --- structs
struct Point
  {
   int               x;
   int               y;
  };

// --- global variables
CCanvas          canvas;
Point            snake[];
Point            food;
ENUM_DIRECTION   direction;
int              score;
bool             game_over;
int              box_size = 20;

void InitGame();
void DrawSnake();
void DrawFood();
void GenerateFood();

//+------------------------------------------------------------------+
//| Script program start function                                    |
//+------------------------------------------------------------------+
void OnStart()
  {
// --- create the canvas
   if(!canvas.CreateBitmapLabel("snake_game", 0, 0, 600, 400, COLOR_FORMAT_XRGB_NOALPHA))
     {
      Print("Error creating canvas");
      return;
     }

   InitGame();

   while(!IsStopped() && !game_over)
     {
      Point new_head;
      int snake_size = ArraySize(snake);
      new_head.x = snake[snake_size - 1].x;
      new_head.y = snake[snake_size - 1].y;

      switch(direction)
        {
         case UP:
            new_head.y--;
            break;
         case DOWN:
            new_head.y++;
            break;
         case LEFT:
            new_head.x--;
            break;
         case RIGHT:
            new_head.x++;
            break;
        }

      if(new_head.x == food.x && new_head.y == food.y)
        {
         score++;
         GenerateFood();
        }
      else
        {
         ArrayRemove(snake, 0, 1);
        }

      ArrayInsert(snake, new_head, ArraySize(snake));

      // --- collision detection
      if(new_head.x < 0 || new_head.x >= canvas.Width() / box_size ||
         new_head.y < 0 || new_head.y >= canvas.Height() / box_size)
        {
         game_over = true;
        }

      for(int i = 0; i < ArraySize(snake) - 1; i++)
        {
         if(new_head.x == snake[i].x && new_head.y == snake[i].y)
           {
            game_over = true;
            break;
           }
        }

      canvas.Erase(XRGB(0, 0, 0));
      DrawSnake();
      DrawFood();

      // --- draw score
      canvas.FontSet("Arial", -20);
      canvas.TextOut(5, 5, "Score: " + (string)score, XRGB(255, 255, 255));

      canvas.Update();
      Sleep(100); // 100ms delay for 10 FPS
     }

   if(game_over)
     {
      canvas.FontSet("Arial", -50, FW_BOLD);
      canvas.TextOut(canvas.Width() / 2 - 100, canvas.Height() / 2 - 25, "Game Over", XRGB(255, 255, 255));
      canvas.Update();
     }
  }
//+------------------------------------------------------------------+
//| Deinitialization function                                        |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   canvas.Destroy();
  }
//+------------------------------------------------------------------+
//| ChartEvent function                                              |
//+------------------------------------------------------------------+
void OnChartEvent(const int id,
                  const long &lparam,
                  const double &dparam,
                  const string &sparam)
  {
   if(id == CHARTEVENT_KEYDOWN)
     {
      switch((int)lparam)
        {
         case 0x26: // Up arrow
            if(direction != DOWN)
               direction = UP;
            break;
         case 0x28: // Down arrow
            if(direction != UP)
               direction = DOWN;
            break;
         case 0x25: // Left arrow
            if(direction != RIGHT)
               direction = LEFT;
            break;
         case 0x27: // Right arrow
            if(direction != LEFT)
               direction = RIGHT;
            break;
        }
     }
  }
//+------------------------------------------------------------------+
//| Initialize the game                                              |
//+------------------------------------------------------------------+
void InitGame()
  {
   game_over = false;
   score = 0;
   direction = RIGHT;

   ArrayResize(snake, 3);
   snake[0].x = 5;
   snake[0].y = 5;
   snake[1].x = 6;
   snake[1].y = 5;
   snake[2].x = 7;
   snake[2].y = 5;

   GenerateFood();
  }
//+------------------------------------------------------------------+
//| Draw the snake                                                   |
//+------------------------------------------------------------------+
void DrawSnake()
  {
   for(int i = 0; i < ArraySize(snake); i++)
     {
      canvas.FillRectangle(snake[i].x * box_size, snake[i].y * box_size,
                           snake[i].x * box_size + box_size, snake[i].y * box_size + box_size,
                           XRGB(0, 255, 0)); // Green snake
     }
  }
//+------------------------------------------------------------------+
//| Draw the food                                                    |
//+------------------------------------------------------------------+
void DrawFood()
  {
   canvas.FillRectangle(food.x * box_size, food.y * box_size,
                        food.x * box_size + box_size, food.y * box_size + box_size,
                        XRGB(255, 0, 0)); // Red food
  }
//+------------------------------------------------------------------+
//| Generate food at a random position                               |
//+------------------------------------------------------------------+
void GenerateFood()
  {
   int width_in_boxes = canvas.Width() / box_size;
   int height_in_boxes = canvas.Height() / box_size;
   bool on_snake;

   do
     {
      on_snake = false;
      food.x = MathRand() % width_in_boxes;
      food.y = MathRand() % height_in_boxes;

      for(int i = 0; i < ArraySize(snake); i++)
        {
         if(food.x == snake[i].x && food.y == snake[i].y)
           {
            on_snake = true;
            break;
           }
        }
     }
   while(on_snake);
  }
//+------------------------------------------------------------------+
