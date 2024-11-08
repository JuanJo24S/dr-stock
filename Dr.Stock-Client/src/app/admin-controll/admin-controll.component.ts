import { CommonModule } from '@angular/common';
import { User } from '../model/user.interface';
import { UserService } from '../service/user.service';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Business } from '../model/business.interface';
import { SharedService } from '../service/shared.service';
import { BusinessService } from '../service/business.service';


@Component({
  selector: 'app-admin-controll',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-controll.component.html',
  styleUrl: './admin-controll.component.css',
})
export default class AdminControllComponent implements OnInit {
  users: User[] = [];

  //User variables
  id: number | null = null;
  search: string = ''; //Also can be userName
  userName: string = '';
  role: string = '';
  password: string = '';
  confirmPassword: string = '';

  //Business variables

  businessName: string = '';
  address: string = '';
  phone: string = '';
  city: string = '';
  state: string = '';


  //Modal variables
  showRegisterModal: boolean = false;
  showChangePasswordModal: boolean = false;
  typeForm: boolean = true;
  isInputFocused: boolean = false;
  typeConfigForm: boolean = true;
  businessAlreadyCreated: boolean = false;

  currentId: number | null = this.authService.getId();
  filteredUsers: User[] = [];

  showConfirmDeleteModal = false;
  selectedItemId: number | null = null;

  constructor(private userService: UserService, private authService: AuthService, private router: Router,
    private sharedService: SharedService, private businessService: BusinessService) { }

  // Abrir el modal de confirmación de eliminación
  openConfirmDeleteModal(itemId: number) {
    this.selectedItemId = itemId;
    this.showConfirmDeleteModal = true;
  }

  // Confirmar la eliminación del ítem
  confirmDelete() {
    if (this.selectedItemId !== null) {
      // Aquí va tu lógica para eliminar el ítem, puedes usar un servicio para hacer la petición HTTP
      this.deleteUser(this.selectedItemId);
      this.closeModal();
      this.selectedItemId = null;
    }
  }

  // Cerrar el modal
  closeModal() {
    this.showConfirmDeleteModal = false;
  }

  businesCheckCreated() {
    this.businessService.getBusiness().subscribe({
      next: (business: Business) => {
        if (business) {
          this.businessAlreadyCreated = true;
          // Asignar valores a las variables de la clase correctamente
          this.businessName = business.businessName;
          this.address = business.address;
          this.phone = business.phone;
          this.city = business.city;
          this.state = business.state;
        } else {
          this.businessAlreadyCreated = false;
        }
      },
      error: (error) => {
        console.error('Error al obtener la información del negocio:', error);
        this.businessAlreadyCreated = false;
      },
    });
  }



  filterUsers() {
    const query = this.search.toLowerCase();
    this.filteredUsers = this.users.filter(
      (user) =>
        user.id?.toString().includes(query) ||
        user.userName?.toLocaleLowerCase().includes(query)
    );
  }

  updateCurrentId() {
    this.currentId = this.authService.getId();
  }

  loadUsers() {
    this.userService.list().subscribe({
      next: (users: User[]) => {
        this.users = users;
      },
      error: (error) => {
        console.error('Error al obtener usuarios:', error);
      },
    });
  }


  deleteUser(id: number | null) {
    if (id === null) {
      console.error('No se ha seleccionado un producto para eliminar');
      return;
    }

    this.userService.deleteUser(id).subscribe({
      next: () => {
        console.log('Usuario eliminado exitosamente', id);
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error al eliminar el usuario', id, error);
      },
    });
  }

  create() {
    if (!this.search || !this.role || !this.password || !this.confirmPassword) {
      alert('Todos los campos son obligatorios');
      return;
    }
    if (this.password !== this.confirmPassword) {
      alert('Las contraseñas no coinciden');
      return;
    }

    const account: User = this.userInfo();

    this.authService.createAccount(account).subscribe({
      next: () => {
        this.closeRegisterModal();
        this.clearFields();
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error en el registro', error);
        alert('Error en el registro: ' + error.message);
      },
    });
  }

  updateUser() {
    if (this.id === null) {
      console.error('No se ha seleccionado un usuario para editar');
      return;
    }

    const user: User = this.userInfo();
    this.userService.update(this.id, user).subscribe({
      next: () => {
        console.log('Usuario actualizado exitosamente', user.id);
        this.isCurrentUser();
        this.closeRegisterModal();
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error al actualizar el usuario', user.id, error);
      },
    });
  }




  changePassword() {
    if (this.id === null) {
      console.error('No se ha seleccionado un usuario para editar');
      return;
    }

    const user: User = this.userInfo();
    this.authService.changePassword(this.id, user).subscribe({
      next: () => {
        this.logOut();

      }
    })
  }


  conditionalBtn() {
    (!this.typeForm) ? this.updateUser() : this.create();
  }

  selectedUser(user: User) {
    this.id = user.id ?? null;
    this.search = user.userName || "";
    this.role = user.role || ""
    this.isInputFocused = false;

  }

  isCurrentUser() {
    if (this.currentId === this.id) {
      this.logOut()
    }
  }

  logOut() {
    alert("Cerrando seccion por edicion de usuario local")
    localStorage.clear();
    this.router.navigate(['/auth']);
  }


  editUserModal() {
    this.typeForm = false;
    this.showRegisterModal = true;
  }

  openRegisterModal() {
    this.typeForm = true;
    this.showRegisterModal = true;
  }

  closeRegisterModal() {
    this.showRegisterModal = false;
  }

  openChangePasswordModal() {
    this.showChangePasswordModal = true;
  }

  closeChangePasswordModal() {
    this.showChangePasswordModal = false;
  }

  onConfigFormChange(showConfigForm: boolean) {
    this.typeConfigForm = showConfigForm;
  }

  createBusiness() {
    const busines: Business = this.business();

    this.businessService.createBusiness(busines).subscribe({
      next: () => {
        this.businessAlreadyCreated = false;
        this.registerBusiness();
        this.businesCheckCreated();
        alert("Business already created");
      }
    });
  }

  updateBusinessData() {

    const busines: Business = this.business();

    this.businessService.updateBusiness(busines).subscribe({
      next: () => {
        alert("Negocio actualizado")
        this.businesCheckCreated();
      }
    });
  }

  conditionalBusiness() {
    (!this.businessAlreadyCreated) ? this.createBusiness() : this.updateBusinessData();
  }

  registerBusiness(): Business {

    return {
      businessName: this.businessName || "",
      address: this.address || "",
      phone: this.phone || "",
      city: this.city || "",
      state: this.state || "",
    }
  }

  ngOnInit(): void {

    this.sharedService.booleanValue$.subscribe(value => {
      this.typeConfigForm = value;
      // console.log("cambio en : ", value)
    })

    this.updateCurrentId();
    this.loadUsers();
    this.businesCheckCreated();
    // console.log("inicializado en : ", this.typeConfigForm)
  }

  clearFields() {
    this.id = null;
    this.search = '';
    this.role = '';
    this.password = '';
    this.confirmPassword = '';
  }

  private userInfo(): User {
    return {
      id: this.id,
      userName: this.search,
      role: this.role,
      password: this.password,
    };
  }

  private business(): Business {
    return {
      businessName: this.businessName,
      address: this.address,
      phone: this.phone,
      city: this.city,
      state: this.state,
    }
  };
}
