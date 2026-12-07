-- Run this file once to create the database and its tables.
CREATE DATABASE ChatApp;
GO

USE ChatApp;
GO

CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(100) NOT NULL UNIQUE,
    PasswordHash VARBINARY(128) NOT NULL
);
GO

CREATE TABLE Chats (
    ChatId INT IDENTITY(1,1) PRIMARY KEY,
    User1Id INT NOT NULL REFERENCES Users(UserId),
    User2Id INT NOT NULL REFERENCES Users(UserId),
    CHECK (User1Id <> User2Id)
);
GO

CREATE TABLE Messages (
    MessageId INT IDENTITY(1,1) PRIMARY KEY,
    ChatId INT NOT NULL REFERENCES Chats(ChatId),
    SenderId INT NOT NULL REFERENCES Users(UserId),
    ReceiverId INT NOT NULL REFERENCES Users(UserId),
    Content NVARCHAR(MAX) NOT NULL,
    SentAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- Register a user.
CREATE PROCEDURE RegisterUser
    @Username NVARCHAR(100),
    @Password NVARCHAR(128)
AS
BEGIN
    INSERT INTO Users (Username, PasswordHash)
    VALUES (@Username, PWDENCRYPT(@Password));
END;
GO

-- Return the user if the username and password match.
CREATE PROCEDURE ValidateUser
    @Username NVARCHAR(100),
    @Password NVARCHAR(128)
AS
BEGIN
    SELECT UserId, Username
    FROM Users
    WHERE Username = @Username
      AND PWDCOMPARE(@Password, PasswordHash) = 1;
END;
GO

-- Create a chat between two users.
CREATE PROCEDURE CreateChat
    @User1Id INT,
    @User2Id INT
AS
BEGIN
    INSERT INTO Chats (User1Id, User2Id)
    VALUES (@User1Id, @User2Id);
END;
GO

-- List a user's chats.
CREATE PROCEDURE GetChats
    @UserId INT
AS
BEGIN
    SELECT ChatId, User1Id, User2Id
    FROM Chats
    WHERE User1Id = @UserId OR User2Id = @UserId;
END;
GO

-- Get the messages in a chat for one of its users.
CREATE OR ALTER PROCEDURE GetChat
    @ChatId INT,
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT ChatId, User1Id, User2Id
    FROM Chats
    WHERE ChatId = @ChatId AND (User1Id = @UserId OR User2Id = @UserId);

    SELECT Messages.MessageId, Messages.SenderId, Messages.ReceiverId,
           Messages.Content, Messages.SentAt
    FROM Messages
    JOIN Chats ON Messages.ChatId = Chats.ChatId
    WHERE Chats.ChatId = @ChatId
      AND (Chats.User1Id = @UserId OR Chats.User2Id = @UserId)
    ORDER BY Messages.SentAt, Messages.MessageId;
END;
GO

-- Send a message to the other user in the chat.
CREATE PROCEDURE SendMessage
    @ChatId INT,
    @SenderId INT,
    @Content NVARCHAR(MAX)
AS
BEGIN
    INSERT INTO Messages (ChatId, SenderId, ReceiverId, Content)
    SELECT ChatId, @SenderId,
           CASE WHEN User1Id = @SenderId THEN User2Id ELSE User1Id END,
           @Content
    FROM Chats
    WHERE ChatId = @ChatId
      AND (User1Id = @SenderId OR User2Id = @SenderId);
END;
GO
