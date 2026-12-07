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
	ChatName NVARCHAR(100) NULL
);
GO

CREATE TABLE ChatMembers (
	ChatId INT NOT NULL REFERENCES Chats(ChatId),
	UserId INT NOT NULL REFERENCES Users(UserId),
	PRIMARY KEY (ChatId, UserId)
);
GO

CREATE TABLE Messages (
	MessageId INT IDENTITY(1,1) PRIMARY KEY,
	ChatId INT NOT NULL REFERENCES Chats(ChatId),
	SenderId INT NOT NULL,
	Content NVARCHAR(MAX) NOT NULL,
	SentAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
	FOREIGN KEY (ChatId, SenderId) REFERENCES ChatMembers(ChatId, UserId)
);
GO

CREATE PROCEDURE RegisterUser
	@Username NVARCHAR(100),
	@Password NVARCHAR(128)
AS
BEGIN
	INSERT INTO Users (Username, PasswordHash)
		VALUES (@Username, PWDENCRYPT(@Password));
END
GO

CREATE PROCEDURE ValidateUser
	@Username NVARCHAR(100),
	@Password NVARCHAR(128)
AS
BEGIN
	SELECT UserId, Username FROM Users
		WHERE Username = @Username AND PWDCOMPARE(@Password, PasswordHash) = 1;
END
GO

CREATE PROCEDURE CreateChat
	@User1Id INT,
	@User2Id INT,
	@ChatName NVARCHAR(100) = NULL
AS
BEGIN
	IF @User1Id IS NULL OR @User2Id IS NULL OR @User1Id = @User2Id
	BEGIN
		RETURN -1;
	END
	IF NOT EXISTS (SELECT * FROM Users WHERE UserId = @User1Id) OR
	   NOT EXISTS (SELECT * FROM Users WHERE UserId = @User2Id)
	BEGIN
		RETURN -1;
	END

	INSERT INTO Chats (ChatName) VALUES (@ChatName);
	DECLARE @ChatId INT;
	SET @ChatId = SCOPE_IDENTITY();
	INSERT INTO ChatMembers (ChatId, UserId)
		VALUES (@ChatId, @User1Id), (@ChatId, @User2Id);
	SELECT ChatId, ChatName FROM Chats WHERE ChatId = @ChatId;
	RETURN 0;
END
GO

CREATE PROCEDURE AddChatMember
	@ChatId INT,
	@UserId INT,
	@NewUserId INT
AS
BEGIN
	IF NOT EXISTS (SELECT * FROM ChatMembers WHERE ChatId = @ChatId AND UserId = @UserId)
	BEGIN
		RETURN -1;
	END
	IF NOT EXISTS (SELECT * FROM Users WHERE UserId = @NewUserId)
	BEGIN
		RETURN -1;
	END
	IF EXISTS (SELECT * FROM ChatMembers WHERE ChatId = @ChatId AND UserId = @NewUserId)
	BEGIN
		RETURN -2;
	END
	INSERT INTO ChatMembers (ChatId, UserId) VALUES (@ChatId, @NewUserId);
	RETURN 0;
END
GO

CREATE PROCEDURE GetChats
	@UserId INT
AS
BEGIN
	SELECT Chats.ChatId, Chats.ChatName FROM Chats
		JOIN ChatMembers ON Chats.ChatId = ChatMembers.ChatId
		WHERE ChatMembers.UserId = @UserId;
END
GO

CREATE PROCEDURE GetChat
	@ChatId INT,
	@UserId INT
AS
BEGIN
	SELECT Chats.ChatId, Chats.ChatName FROM Chats
		JOIN ChatMembers ON Chats.ChatId = ChatMembers.ChatId
		WHERE Chats.ChatId = @ChatId AND ChatMembers.UserId = @UserId;

	SELECT Users.UserId, Users.Username FROM ChatMembers
		JOIN Users ON ChatMembers.UserId = Users.UserId
		WHERE ChatMembers.ChatId = @ChatId
		AND EXISTS (SELECT * FROM ChatMembers AS Requester
			WHERE Requester.ChatId = @ChatId AND Requester.UserId = @UserId);

	SELECT Messages.MessageId, Messages.SenderId, Messages.Content, Messages.SentAt
		FROM Messages
		WHERE Messages.ChatId = @ChatId
		AND EXISTS (SELECT * FROM ChatMembers
			WHERE ChatMembers.ChatId = @ChatId AND ChatMembers.UserId = @UserId)
		ORDER BY Messages.SentAt, Messages.MessageId;
END
GO

CREATE PROCEDURE SendMessage
	@ChatId INT,
	@SenderId INT,
	@Content NVARCHAR(MAX)
AS
BEGIN
	IF NOT EXISTS (SELECT * FROM ChatMembers WHERE ChatId = @ChatId AND UserId = @SenderId)
	BEGIN
		RETURN -1;
	END
	INSERT INTO Messages (ChatId, SenderId, Content)
		VALUES (@ChatId, @SenderId, @Content);
	RETURN 0;
END
GO
