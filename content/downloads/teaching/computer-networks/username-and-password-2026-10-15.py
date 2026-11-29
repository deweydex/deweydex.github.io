# dewmini export — 2026-10-15
#
# The `# %%` lines below mark where one cell ends and the next
# begins. Python ignores them, so this file runs as an ordinary
# script; editors that understand the convention show it as cells.
# Delete these lines and nothing changes.

# %%
username = "jsaaron"
password = "supersecretpassword"
logged_in = False 

inputted_username = input("what is your username? ")
if inputted_username == username:
    # here we know the username is correct, so now we need to check the password
    inputted_password = input("what is your password? ")
    # we might also want to have the user only be able to type in the password 3 times
    if inputted_password == password:
        print("you're in: your username and password were correct!")
        logged_in = True
    else:
        print("Your password that you typed was WRONG!")
else:
    print("Your username that you typed was WRONG!")
if logged_in: #if logged_in is True...
    # if we are logged in, lets let the user change their username and password!
    # lets ask them if they want to change their password!
    change_password = input("do you want to change your password? yes/no")
    if change_password == "yes":
        # What variables do we have access to? 
        # we have username, password, logged_in
        print("Please type in your new password")
        print("Your new password should be at least 10 characters long")
        print("It should have a capital letter and a special character!")
        first_attempt_at_password = input("Please type in a new password: ")
        second_attempt_at_password = input("Please type your new password again: ")
        if first_attempt_at_password == second_attempt_at_password:
            password = first_attempt_at_password
        else:
            print("OH NO! Your two attempts were not equal!")
            
        print("Your password is ", password)
        # I want to tell them to have:
            # at least 10 characters #
            # a capital letter
            # a special character
            

    
    else:
        print("No worries, your username and password are safe with us!")

